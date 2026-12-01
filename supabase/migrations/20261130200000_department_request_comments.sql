begin;
create table public.department_request_comments(
 id uuid primary key,
 request_id uuid not null references public.department_requests(id) on delete cascade,
 organization_id uuid not null references public.organizations(id) on delete cascade,
 author_id uuid references public.profiles(id) on delete set null,
 body text not null check(length(btrim(body)) between 1 and 4000),
 created_at timestamptz not null default clock_timestamp()
);
create index request_comments_history on public.department_request_comments(request_id,created_at desc,id desc);
alter table public.department_request_comments enable row level security;
revoke all on public.department_request_comments from public,anon,authenticated;

create function public.department_request_comments_page(target_organization uuid,target_request uuid,before_comment uuid default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare r public.department_requests%rowtype; cursor_time timestamptz; result jsonb; role_value public.org_role;
begin
 select * into r from public.department_requests where id=target_request and organization_id=target_organization;
 select role into role_value from public.organization_memberships where organization_id=target_organization and profile_id=auth.uid();
 if r.id is null or role_value is null or not (r.requested_by is not distinct from auth.uid() or private.can_manage_department_request(r.organization_id,r.department_id)) then raise exception 'Request unavailable.' using errcode='42501';end if;
 if before_comment is not null then
  select created_at into cursor_time from public.department_request_comments where id=before_comment and request_id=r.id;
  if not found then raise exception 'Reopen the discussion to load older comments.' using errcode='22023';end if;
 end if;
 select jsonb_build_object('canComment',r.archived_at is null and role_value in ('org_admin','team_lead','member'),
 'comments',coalesce(jsonb_agg(jsonb_build_object('id',c.id,'body',c.body,'createdAt',c.created_at,'author',coalesce(p.full_name,'Former employee'),'isMine',c.author_id=auth.uid()) order by c.created_at desc,c.id desc),'[]'::jsonb),
 'hasMore',(select count(*)>20 from (select 1 from public.department_request_comments x where x.request_id=r.id and (before_comment is null or (x.created_at,x.id)<(cursor_time,before_comment)) limit 21)rest))
 into result from (select * from public.department_request_comments x where x.request_id=r.id and (before_comment is null or (x.created_at,x.id)<(cursor_time,before_comment)) order by x.created_at desc,x.id desc limit 20)c
 left join public.profiles p on p.id=c.author_id;
 return result;
end;$$;
revoke all on function public.department_request_comments_page(uuid,uuid,uuid) from public,anon;
grant execute on function public.department_request_comments_page(uuid,uuid,uuid) to authenticated;

create function public.add_department_request_comment(target_organization uuid,target_request uuid,comment_id uuid,comment_body text) returns uuid
language plpgsql security definer set search_path='' as $$
declare r public.department_requests%rowtype; recipient uuid; role_value public.org_role;
begin
 select * into r from public.department_requests where id=target_request and organization_id=target_organization for update;
 select role into role_value from public.organization_memberships where organization_id=target_organization and profile_id=auth.uid();
 if r.id is null or role_value is null or role_value not in ('org_admin','team_lead','member')
 or not (r.requested_by is not distinct from auth.uid() or private.can_manage_department_request(r.organization_id,r.department_id)) then raise exception 'Request discussion permission required.' using errcode='42501';end if;
 -- Repeated delivery of the same comment never creates a second comment or notification.
 if exists(select 1 from public.department_request_comments where id=comment_id and request_id=r.id and author_id=auth.uid()) then return comment_id;end if;
 if r.archived_at is not null then raise exception 'Restore the request before adding a comment.' using errcode='22023';end if;
 if comment_id is null or comment_body is null or length(btrim(comment_body)) not between 1 and 4000 then raise exception 'Write a comment of up to 4,000 characters.' using errcode='22023';end if;
 insert into public.department_request_comments(id,request_id,organization_id,author_id,body) values(comment_id,r.id,r.organization_id,auth.uid(),btrim(comment_body));
 for recipient in select o.profile_id from public.organization_memberships o where o.organization_id=r.organization_id and o.profile_id<>auth.uid()
 and (o.profile_id=r.requested_by or o.role='org_admin' or (o.role='team_lead' and exists(select 1 from public.department_memberships d
 where d.organization_id=r.organization_id and d.department_id=r.department_id and d.profile_id=o.profile_id and d.role='manager')))
 loop perform private.emit_request_notification(r.id,recipient,'comment:'||comment_id::text,'New comment on your department request');end loop;
 return comment_id;
end;$$;
revoke all on function public.add_department_request_comment(uuid,uuid,uuid,text) from public,anon;
grant execute on function public.add_department_request_comment(uuid,uuid,uuid,text) to authenticated;
commit;
