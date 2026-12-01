begin;
create table public.task_checklist_items(
 id uuid primary key,
 task_id uuid not null references public.tasks(id) on delete cascade,
 organization_id uuid not null references public.organizations(id) on delete cascade,
 title text not null check(length(btrim(title)) between 1 and 240),
 completed_at timestamptz,
 removed_at timestamptz,
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp()
);
create index task_checklist_order on public.task_checklist_items(task_id,created_at,id);
alter table public.task_checklist_items enable row level security;
revoke all on public.task_checklist_items from public,anon,authenticated;

create function private.task_checklist_access(target_task uuid,mode text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.tasks t join public.projects p on p.id=t.project_id and p.organization_id=t.organization_id
 join public.organization_memberships o on o.organization_id=t.organization_id and o.profile_id=auth.uid()
 where t.id=target_task and t.archived_at is null and p.archived_at is null and t.status in ('todo','in_progress')
 and private.task_work_access(t.id,auth.uid(),'read') and o.role<>'viewer'
 and case mode when 'manage' then private.can_write_project(p.id)
 when 'toggle' then private.can_write_project(p.id) or private.task_work_access(t.id,auth.uid(),'submit') else false end);
$$;
revoke all on function private.task_checklist_access(uuid,text) from public,anon,authenticated;

create function public.task_checklist_panel(target_organization uuid,target_task uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare t public.tasks%rowtype; result jsonb;
begin
 select * into t from public.tasks where id=target_task and organization_id=target_organization;
 if t.id is null or not private.task_work_access(t.id,auth.uid(),'read') then raise exception 'Task unavailable.' using errcode='42501';end if;
 select jsonb_build_object('canManage',private.task_checklist_access(t.id,'manage'),'canToggle',private.task_checklist_access(t.id,'toggle'),
 'items',coalesce(jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'completedAt',c.completed_at,'removedAt',c.removed_at,'updatedAt',c.updated_at) order by c.created_at,c.id),'[]'::jsonb))
 into result from public.task_checklist_items c where c.task_id=t.id and (c.removed_at is null or private.task_checklist_access(t.id,'manage'));
 return result;
end;$$;
revoke all on function public.task_checklist_panel(uuid,uuid) from public,anon;
grant execute on function public.task_checklist_panel(uuid,uuid) to authenticated;

create function public.change_task_checklist(target_organization uuid,target_task uuid,item_id uuid,action text,item_title text default '',is_complete boolean default false,expected_updated_at timestamptz default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare t public.tasks%rowtype; item public.task_checklist_items%rowtype;
begin
 -- Match the task workflow lock order: do not change the brief during a pending review.
 select * into t from public.tasks where id=target_task and organization_id=target_organization for update;
 if t.id is null or not private.task_checklist_access(t.id,case when action='toggle' then 'toggle' else 'manage' end) then raise exception 'Checklist is read-only, or task permission is required.' using errcode='42501';end if;
 if action is null or action not in ('add','rename','toggle','remove','restore') or item_id is null then raise exception 'Invalid checklist action.' using errcode='22023';end if;
 if action in ('add','rename') and (item_title is null or length(btrim(item_title)) not between 1 and 240) then raise exception 'Enter a step of up to 240 characters.' using errcode='22023';end if;
 if action='add' then
  if exists(select 1 from public.task_checklist_items where id=item_id and task_id=t.id) then return item_id;end if;
  if (select count(*) from public.task_checklist_items where task_id=t.id and removed_at is null)>=50 then raise exception 'A task can have up to 50 active checklist steps.' using errcode='22023';end if;
  insert into public.task_checklist_items(id,task_id,organization_id,title) values(item_id,t.id,t.organization_id,btrim(item_title));
  return item_id;
 end if;
 select * into item from public.task_checklist_items where id=item_id and task_id=t.id for update;
 if not found then raise exception 'Checklist step unavailable.' using errcode='42501';end if;
 if expected_updated_at is null or expected_updated_at is distinct from item.updated_at then raise exception 'This step changed. Refresh the checklist before editing.' using errcode='22023';end if;
 if action='restore' then
  if item.removed_at is null then return item_id;end if;
  if (select count(*) from public.task_checklist_items where task_id=t.id and removed_at is null)>=50 then raise exception 'A task can have up to 50 active checklist steps.' using errcode='22023';end if;
 elsif item.removed_at is not null then raise exception 'Restore this step before editing.' using errcode='22023';end if;
 if action='toggle' and is_complete is null then raise exception 'Choose complete or incomplete.' using errcode='22023';end if;
 update public.task_checklist_items set
 title=case when action='rename' then btrim(item_title) else title end,
 completed_at=case when action='toggle' then case when is_complete then coalesce(completed_at,clock_timestamp()) else null end else completed_at end,
 removed_at=case when action='remove' then clock_timestamp() when action='restore' then null else removed_at end,
 updated_at=clock_timestamp() where id=item.id;
 return item.id;
end;$$;
revoke all on function public.change_task_checklist(uuid,uuid,uuid,text,text,boolean,timestamptz) from public,anon;
grant execute on function public.change_task_checklist(uuid,uuid,uuid,text,text,boolean,timestamptz) to authenticated;
commit;
