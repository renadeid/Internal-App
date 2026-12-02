begin;
create or replace function public.create_viewer_link(target_organization uuid,target_resource text,resource_kind text,link_token text,asset_snapshot jsonb default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare content jsonb; result uuid;
begin
 if not private.is_org_admin(target_organization) then raise exception 'Super admin required' using errcode='42501'; end if;
 if resource_kind='project' then
  select jsonb_build_object('title',p.name,'description',p.description,'status',p.status,'due',p.due_on,
   'tasks',coalesce((select jsonb_agg(jsonb_build_object('title',t.title,'description',t.description,'status',t.status,'due',t.due_on) order by t.created_at)
    from public.tasks t where t.project_id=p.id and t.organization_id=p.organization_id and t.archived_at is null),'[]'::jsonb)) into content
  from public.projects p where p.id::text=target_resource and p.organization_id=target_organization and p.archived_at is null;
  if coalesce(asset_snapshot->>'includeProjectFiles','false')='true' then
   content:=content||jsonb_build_object('files',coalesce((
    select jsonb_agg(jsonb_build_object('id',a.id,'title',a.name,'description',a.description,'type',a.type,'versionId',v.id) order by a.name,a.id)
    from public.asset_project_links l join public.assets a on a.id=l.asset_id and a.organization_id=l.organization_id
    join lateral(select av.id from public.asset_versions av where av.asset_id=a.id and av.organization_id=a.organization_id and av.storage_bucket='shared-assets' and av.storage_path is not null order by av.number desc limit 1)v on true
    where l.project_id::text=target_resource and l.organization_id=target_organization and a.archived_at is null
   ),'[]'::jsonb));
  end if;
 elsif resource_kind='asset' then
  select jsonb_build_object('title',a.name,'description',a.description,'type',a.type,'sharedAssetId',a.id,'versionId',v.id,'url',coalesce(a.external_url,'')) into content
  from public.assets a left join lateral(select id from public.asset_versions where asset_id=a.id and storage_bucket='shared-assets' and storage_path is not null order by number desc limit 1)v on true
  where a.id::text=target_resource and a.organization_id=target_organization and a.archived_at is null;
  if content is null then
   if target_resource ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Asset unavailable' using errcode='22023'; end if;
   if coalesce(length(btrim(asset_snapshot->>'title')),0)=0 or length(asset_snapshot::text)>20000 then raise exception 'Invalid asset' using errcode='22023'; end if;
   content:=jsonb_build_object('title',asset_snapshot->>'title','description',asset_snapshot->>'description','url',asset_snapshot->>'url','type',asset_snapshot->>'type');
  end if;
 else raise exception 'Invalid kind' using errcode='22023'; end if;
 if content is null then raise exception 'Resource unavailable' using errcode='22023'; end if;
 insert into public.viewer_links(organization_id,resource_id,kind,token,snapshot,created_by) values(target_organization,target_resource,resource_kind,link_token,content,auth.uid()) returning id into result;
 return result;
end; $$;


commit;
