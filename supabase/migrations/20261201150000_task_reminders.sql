begin;
create table public.task_reminders (
 id uuid primary key,
 organization_id uuid not null references public.organizations(id) on delete cascade,
 task_id uuid not null references public.tasks(id) on delete cascade,
 recipient_id uuid not null references public.profiles(id) on delete cascade,
 sender_id uuid references public.profiles(id) on delete set null,
 message text not null check(char_length(btrim(message)) between 1 and 600),
 created_at timestamptz not null default now()
);
create index task_reminders_latest on public.task_reminders(task_id,recipient_id,created_at desc);
alter table public.task_reminders enable row level security;
revoke all on public.task_reminders from public,anon,authenticated;

-- Preserve existing notification protections and allow only the reminder RPC's scoped operation.
create or replace function private.enforce_notification_update() returns trigger
language plpgsql set search_path='' as $$
begin
 if tg_op='INSERT' then
  if not private.operation_is_open('notification',new.activity_event_id)
   and not (new.department_request_id is not null and private.operation_is_open('request_notification',new.id))
   and not (new.event_key='task-reminder:'||new.id::text and private.operation_is_open('task_reminder',new.id))
  then raise exception 'notifications are created by the database' using errcode='42501';end if;
  return new;
 end if;
 if new.organization_id is distinct from old.organization_id or new.recipient_id is distinct from old.recipient_id
 or new.activity_event_id is distinct from old.activity_event_id or new.title is distinct from old.title
 or new.created_at is distinct from old.created_at or new.department_request_id is distinct from old.department_request_id
 or new.task_id is distinct from old.task_id or new.event_key is distinct from old.event_key
 then raise exception 'only read_at can change on a notification';end if;
 return new;
end;$$;
create function private.can_read_task_reminder(target_task uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select private.task_work_access(target_task,auth.uid(),'read');
$$;
revoke all on function private.can_read_task_reminder(uuid) from public,anon;
grant execute on function private.can_read_task_reminder(uuid) to authenticated;
create policy notification_reminder_current_access on public.notifications as restrictive for select to authenticated
 using(not coalesce(event_key like 'task-reminder:%',false) or private.can_read_task_reminder(task_id));

create function public.task_reminder_panel(target_organization uuid,target_task uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare t public.tasks%rowtype; last_sent timestamptz; recipient_name text; blocked text;
begin
 if not exists(select 1 from public.organization_memberships where organization_id=target_organization and profile_id=auth.uid() and role='org_admin')
 then raise exception 'Super admin access required.' using errcode='42501';end if;
 select * into t from public.tasks where id=target_task and organization_id=target_organization;
 if not found or not private.task_work_access(t.id,auth.uid(),'read') then raise exception 'Task unavailable.' using errcode='42501';end if;
 select max(created_at) into last_sent from public.task_reminders where task_id=t.id and recipient_id=t.assignee_id;
 select coalesce(nullif(btrim(full_name),''),email) into recipient_name from public.profiles where id=t.assignee_id;
 if t.archived_at is not null or exists(select 1 from public.projects where id=t.project_id and archived_at is not null) then blocked:='This task or project is archived.';
 elsif t.status='done' then blocked:='This task is already complete.';
 elsif t.assignee_id is null then blocked:='Assign this task before sending a reminder.';
 elsif t.assignee_id=auth.uid() then blocked:='This task is assigned to you.';
 elsif t.due_on is null or t.due_on >= (now() at time zone 'Africa/Cairo')::date then blocked:='This task is not overdue.';
 elsif not exists(select 1 from public.organization_memberships where organization_id=t.organization_id and profile_id=t.assignee_id)
 or not private.task_work_access(t.id,t.assignee_id,'read') then blocked:='The assignee no longer has access to this task.';
 elsif last_sent > now()-interval '24 hours' then blocked:='A reminder was already sent in the last 24 hours.';
 end if;
 return jsonb_build_object('canSend',blocked is null,'reason',blocked,'recipientId',t.assignee_id,'recipientName',recipient_name,'taskTitle',t.title,'lastSentAt',last_sent,'nextAllowedAt',case when last_sent is not null then last_sent+interval '24 hours' end);
end;$$;

create function public.send_task_reminder(target_organization uuid,target_task uuid,expected_assignee uuid,request_id uuid,reminder_message text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare panel jsonb; t public.tasks%rowtype; previous public.task_reminders%rowtype; sender_name text; sent_at timestamptz;
begin
 if not exists(select 1 from public.organization_memberships where organization_id=target_organization and profile_id=auth.uid() and role='org_admin')
 then raise exception 'Super admin access required.' using errcode='42501';end if;
 if request_id is null or expected_assignee is null or reminder_message is null or char_length(btrim(reminder_message)) not between 1 and 600 then raise exception 'Enter a message of 1 to 600 characters.' using errcode='22023';end if;
 -- Lock the task to serialize concurrent sends and assignment changes.
 select * into t from public.tasks where id=target_task and organization_id=target_organization for update;
 if not found then raise exception 'Task unavailable.' using errcode='42501';end if;
 select * into previous from public.task_reminders where id=request_id;
 if found then
  if previous.organization_id<>target_organization or previous.task_id<>target_task or previous.sender_id is distinct from auth.uid() or previous.recipient_id<>expected_assignee or previous.message<>btrim(reminder_message)
  then raise exception 'Reopen the reminder and try again.' using errcode='22023';end if;
  return jsonb_build_object('sentAt',previous.created_at,'alreadySent',true);
 end if;
 if t.assignee_id is distinct from expected_assignee then raise exception 'The assignee changed. Reopen the reminder before sending.' using errcode='22023';end if;
 panel:=public.task_reminder_panel(target_organization,target_task);
 if not (panel->>'canSend')::boolean then raise exception '%',panel->>'reason' using errcode='22023';end if;
 insert into public.task_reminders(id,organization_id,task_id,recipient_id,sender_id,message)
 values(request_id,target_organization,target_task,t.assignee_id,auth.uid(),btrim(reminder_message)) returning created_at into sent_at;
 select coalesce(nullif(btrim(full_name),''),'Super admin') into sender_name from public.profiles where id=auth.uid();
 perform private.open_operation('task_reminder',request_id);
 insert into public.notifications(id,organization_id,recipient_id,task_id,event_key,title)
 values(request_id,target_organization,t.assignee_id,target_task,'task-reminder:'||request_id::text,'Reminder from '||sender_name||' — '||t.title||': '||btrim(reminder_message));
 perform private.close_operation('task_reminder',request_id);
 return jsonb_build_object('sentAt',sent_at,'alreadySent',false);
end;$$;
revoke all on function public.task_reminder_panel(uuid,uuid),public.send_task_reminder(uuid,uuid,uuid,uuid,text) from public,anon;
grant execute on function public.task_reminder_panel(uuid,uuid),public.send_task_reminder(uuid,uuid,uuid,uuid,text) to authenticated;
commit;
