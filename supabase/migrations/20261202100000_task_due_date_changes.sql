begin;
create table public.task_due_date_changes (
 id uuid primary key,
 organization_id uuid not null references public.organizations(id) on delete cascade,
 task_id uuid not null references public.tasks(id) on delete cascade,
 changed_by uuid references public.profiles(id) on delete set null,
 assignee_id uuid references public.profiles(id) on delete set null,
 old_due_on date,
 new_due_on date not null,
 reason text not null check(char_length(btrim(reason)) between 1 and 1000),
 created_at timestamptz not null default now()
);
create index task_due_date_changes_history on public.task_due_date_changes(task_id,created_at desc);
alter table public.task_due_date_changes enable row level security;
revoke all on public.task_due_date_changes from public,anon,authenticated;

create or replace function private.fanout_notifications() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.project_id is null or new.verb in ('task_submitted','task_approved','task_changes_requested','task_due_date_changed') then return null;end if;
 perform private.open_operation('notification',new.id);
 insert into public.notifications(organization_id,recipient_id,activity_event_id,title)
 select new.organization_id,m.profile_id,new.id,new.summary from public.project_members m where m.project_id=new.project_id and m.profile_id is distinct from new.actor_id;
 perform private.close_operation('notification',new.id);return null;
end;$$;
create policy notification_due_date_current_access on public.notifications as restrictive for select to authenticated
 using(not coalesce(event_key like 'task-due-date:%',false) or private.can_read_task_reminder(task_id));

create function public.task_due_date_panel(target_organization uuid,target_task uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare t public.tasks%rowtype; can_change boolean; recipient_name text; history jsonb;
begin
 select * into t from public.tasks where id=target_task and organization_id=target_organization;
 if not found or not private.task_work_access(t.id,auth.uid(),'read') then raise exception 'Task unavailable.' using errcode='42501';end if;
 can_change:=exists(select 1 from public.organization_memberships where organization_id=target_organization and profile_id=auth.uid() and role='org_admin')
 and t.archived_at is null and t.status<>'done' and exists(select 1 from public.projects where id=t.project_id and archived_at is null);
 select coalesce(nullif(btrim(full_name),''),email) into recipient_name from public.profiles where id=t.assignee_id;
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'oldDueOn',c.old_due_on,'newDueOn',c.new_due_on,'reason',c.reason,'changedBy',coalesce(nullif(btrim(p.full_name),''),'Former employee'),'createdAt',c.created_at) order by c.created_at desc,c.id),'[]'::jsonb)
 into history from public.task_due_date_changes c left join public.profiles p on p.id=c.changed_by
 where c.task_id=t.id and (private.task_work_access(t.id,auth.uid(),'history') or c.assignee_id=auth.uid());
 return jsonb_build_object('canChange',can_change,'taskTitle',t.title,'dueOn',t.due_on,'assigneeId',t.assignee_id,'assigneeName',recipient_name,'history',history);
end;$$;

create function public.change_task_due_date(target_organization uuid,target_task uuid,expected_due_on date,expected_assignee uuid,new_due_on date,change_reason text,request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.tasks%rowtype; previous public.task_due_date_changes%rowtype; summary text; changed_at timestamptz;
begin
 if not exists(select 1 from public.organization_memberships where organization_id=target_organization and profile_id=auth.uid() and role='org_admin') then raise exception 'Super admin access required.' using errcode='42501';end if;
 if request_id is null or new_due_on is null or change_reason is null or char_length(btrim(change_reason)) not between 1 and 1000 then raise exception 'Choose a new date and enter a reason of 1 to 1000 characters.' using errcode='22023';end if;
 select * into t from public.tasks where id=target_task and organization_id=target_organization for update;
 if not found or not private.task_work_access(t.id,auth.uid(),'read') then raise exception 'Task unavailable.' using errcode='42501';end if;
 select * into previous from public.task_due_date_changes where id=request_id;
 if found then
  if previous.task_id<>target_task or previous.organization_id<>target_organization or previous.changed_by is distinct from auth.uid() or previous.new_due_on<>new_due_on or previous.old_due_on is distinct from expected_due_on or previous.assignee_id is distinct from expected_assignee or previous.reason<>btrim(change_reason)
  then raise exception 'Reopen the date change and try again.' using errcode='22023';end if;
  return jsonb_build_object('changedAt',previous.created_at,'alreadyChanged',true);
 end if;
 if t.due_on is distinct from expected_due_on or t.assignee_id is distinct from expected_assignee then raise exception 'The date or assignee changed. Reopen this dialog before saving.' using errcode='22023';end if;
 if t.archived_at is not null or t.status='done' or exists(select 1 from public.projects where id=t.project_id and archived_at is not null) then raise exception 'Completed or archived work cannot be rescheduled.' using errcode='22023';end if;
 if new_due_on < (now() at time zone 'Africa/Cairo')::date or new_due_on is not distinct from t.due_on then raise exception 'Choose a different date, today or later.' using errcode='22023';end if;
 insert into public.task_due_date_changes(id,organization_id,task_id,changed_by,assignee_id,old_due_on,new_due_on,reason)
 values(request_id,target_organization,target_task,auth.uid(),t.assignee_id,t.due_on,new_due_on,btrim(change_reason)) returning created_at into changed_at;
 update public.tasks set due_on=new_due_on where id=t.id;
 summary:='Due date changed: '||t.title||' ('||coalesce(t.due_on::text,'No due date')||' → '||new_due_on::text||'). Reason: '||btrim(change_reason);
 perform private.open_operation('activity',request_id);
 insert into public.activity_events(id,organization_id,project_id,task_id,actor_id,verb,summary)
 values(request_id,target_organization,t.project_id,t.id,auth.uid(),'task_due_date_changed',summary);
 perform private.close_operation('activity',request_id);
 if t.assignee_id is not null and t.assignee_id<>auth.uid() and private.task_work_access(t.id,t.assignee_id,'read') then
  perform private.open_operation('notification',request_id);
  insert into public.notifications(id,organization_id,recipient_id,activity_event_id,task_id,event_key,title)
  values(request_id,target_organization,t.assignee_id,request_id,t.id,'task-due-date:'||request_id::text,summary);
  perform private.close_operation('notification',request_id);
 end if;
 return jsonb_build_object('changedAt',changed_at,'alreadyChanged',false);
end;$$;
revoke all on function public.task_due_date_panel(uuid,uuid),public.change_task_due_date(uuid,uuid,date,uuid,date,text,uuid) from public,anon;
grant execute on function public.task_due_date_panel(uuid,uuid),public.change_task_due_date(uuid,uuid,date,uuid,date,text,uuid) to authenticated;
commit;
