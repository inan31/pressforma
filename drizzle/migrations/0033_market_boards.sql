ALTER TABLE public.central_presets DROP CONSTRAINT IF EXISTS central_presets_kind_check;
ALTER TABLE public.central_presets ADD CONSTRAINT central_presets_kind_check CHECK (kind = ANY (ARRAY['papers','plates','sizes','costGroups','digitalMedia','laserPapers','digitalBoards']));
CREATE OR REPLACE FUNCTION public.admin_publish_market(p_data jsonb, p_expected jsonb)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE k text; previous jsonb; current_stamp timestamptz; changed integer:=0; old_item jsonb; new_item jsonb; old_price text; new_price text;
BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin permission required'; END IF;
PERFORM pg_advisory_xact_lock(hashtext('pressforma_market_publish'));
FOREACH k IN ARRAY ARRAY['papers','plates','sizes','costGroups','digitalMedia','laserPapers','digitalBoards'] LOOP
 IF p_data->k IS NULL AND k IN ('digitalMedia','laserPapers','digitalBoards') THEN CONTINUE; END IF;
 IF jsonb_typeof(p_data->k) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid market section'; END IF;
 SELECT data,updated_at INTO previous,current_stamp FROM public.central_presets WHERE kind=k FOR UPDATE;
 IF current_stamp IS DISTINCT FROM NULLIF(p_expected->>k,'')::timestamptz THEN RAISE EXCEPTION 'Market was changed; reload before saving'; END IF;
 IF previous IS NOT DISTINCT FROM p_data->k THEN CONTINUE; END IF;
 IF previous IS NULL AND jsonb_array_length(p_data->k)=0 THEN CONTINUE; END IF;
 IF k='costGroups' THEN
 FOR new_item IN SELECT i||jsonb_build_object('name',(g->>'name')||' → '||(i->>'name')) FROM jsonb_array_elements(p_data->k) g CROSS JOIN LATERAL jsonb_array_elements(g->'items') i LOOP
 SELECT i INTO old_item FROM jsonb_array_elements(COALESCE(previous,'[]'::jsonb)) g CROSS JOIN LATERAL jsonb_array_elements(g->'items') i WHERE i->>'id'=new_item->>'id' LIMIT 1;
 SELECT COALESCE(NULLIF(string_agg(v,' × ' ORDER BY ord) FILTER (WHERE v<>''),''),old_item->>'total','') INTO old_price FROM jsonb_array_elements_text(COALESCE(old_item->'f','[]'::jsonb)) WITH ORDINALITY a(v,ord);
 SELECT COALESCE(NULLIF(string_agg(v,' × ' ORDER BY ord) FILTER (WHERE v<>''),''),new_item->>'total','') INTO new_price FROM jsonb_array_elements_text(COALESCE(new_item->'f','[]'::jsonb)) WITH ORDINALITY a(v,ord);
 IF old_item IS NOT NULL AND old_price<>new_price THEN INSERT INTO public.central_price_history(kind,item_id,name,old_price,new_price) VALUES(k,new_item->>'id',new_item->>'name',old_price,new_price); END IF;
 END LOOP;
 ELSE
 FOR new_item IN SELECT value FROM jsonb_array_elements(p_data->k) LOOP
 SELECT value INTO old_item FROM jsonb_array_elements(COALESCE(previous,'[]'::jsonb)) WHERE value->>'id'=new_item->>'id' LIMIT 1;
 IF k='papers' THEN old_price:=COALESCE(old_item->>'price','')||' / '||COALESCE(old_item->>'qty',CASE WHEN old_item->>'unit'='ream' THEN '500' ELSE '1' END); new_price:=COALESCE(new_item->>'price','')||' / '||COALESCE(new_item->>'qty',CASE WHEN new_item->>'unit'='ream' THEN '500' ELSE '1' END);
 ELSIF k='sizes' THEN old_price:=COALESCE(old_item->>'w','')||'×'||COALESCE(old_item->>'h',''); new_price:=COALESCE(new_item->>'w','')||'×'||COALESCE(new_item->>'h','');
 ELSIF k='digitalMedia' THEN old_price:=COALESCE(old_item->>'buyRate',''); new_price:=COALESCE(new_item->>'buyRate','');
 ELSIF k='laserPapers' THEN old_price:=COALESCE(old_item->>'one','')||' / '||COALESCE(old_item->>'two',''); new_price:=COALESCE(new_item->>'one','')||' / '||COALESCE(new_item->>'two','');
 ELSE old_price:=COALESCE(old_item->>'price','');new_price:=COALESCE(new_item->>'price',''); END IF;
 IF old_item IS NOT NULL AND old_price<>new_price THEN INSERT INTO public.central_price_history(kind,item_id,name,old_price,new_price) VALUES(k,new_item->>'id',new_item->>'name',old_price,new_price); END IF;
 END LOOP;
 END IF;
 INSERT INTO public.central_presets(kind,data,updated_at) VALUES(k,p_data->k,now()) ON CONFLICT(kind) DO UPDATE SET data=excluded.data,updated_at=excluded.updated_at;
 changed:=changed+1;
END LOOP;
IF changed>0 THEN INSERT INTO public.admin_audit(actor_id,action,details) VALUES(auth.uid(),'market_published',jsonb_build_object('sections_changed',changed)); END IF;
RETURN changed;
END $function$;