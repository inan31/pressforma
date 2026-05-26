CREATE EXTENSION IF NOT EXISTS "pg_graphql";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "plpgsql";
CREATE EXTENSION IF NOT EXISTS "supabase_vault";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
BEGIN;

--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- Name: app_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.app_role AS ENUM (
    'admin',
    'moderator',
    'user'
);


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  RETURN new;
END;
$$;


--
-- Name: has_role(uuid, public.app_role); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;


--
-- Name: reorder_free_courses_after_delete(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reorder_free_courses_after_delete() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  WITH numbered AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY sort_order NULLS LAST, created_at) as new_order
    FROM public.free_courses
  )
  UPDATE public.free_courses SET sort_order = numbered.new_order
  FROM numbered
  WHERE public.free_courses.id = numbered.id;
  RETURN OLD;
END;
$$;


--
-- Name: reorder_institutes_after_delete(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reorder_institutes_after_delete() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  WITH numbered AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY sort_order NULLS LAST, created_at) as new_order
    FROM public.institutes
  )
  UPDATE public.institutes SET sort_order = numbered.new_order
  FROM numbered
  WHERE public.institutes.id = numbered.id;
  RETURN OLD;
END;
$$;


--
-- Name: reorder_rpl_centers_after_delete(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reorder_rpl_centers_after_delete() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  WITH numbered AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY sort_order NULLS LAST, created_at) as new_order
    FROM public.rpl_centers
  )
  UPDATE public.rpl_centers SET sort_order = numbered.new_order
  FROM numbered
  WHERE public.rpl_centers.id = numbered.id;
  RETURN OLD;
END;
$$;


--
-- Name: set_free_course_sort_order(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_free_course_sort_order() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.sort_order IS NULL THEN
    SELECT COALESCE(MAX(sort_order), 0) + 1 INTO NEW.sort_order FROM public.free_courses;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: set_institute_sort_order(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_institute_sort_order() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.sort_order IS NULL THEN
    SELECT COALESCE(MAX(sort_order), 0) + 1 INTO NEW.sort_order FROM public.institutes;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: set_job_category_sort_order(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_job_category_sort_order() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    SELECT COALESCE(MAX(sort_order), 0) + 1 INTO NEW.sort_order FROM public.job_categories;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: set_job_sort_order(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_job_sort_order() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.sort_order IS NULL OR NEW.sort_order = 0 THEN
    SELECT COALESCE(MAX(sort_order), 0) + 1 INTO NEW.sort_order 
    FROM public.jobs 
    WHERE category_id = NEW.category_id;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: set_rpl_center_sort_order(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_rpl_center_sort_order() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NEW.sort_order IS NULL THEN
    SELECT COALESCE(MAX(sort_order), 0) + 1 INTO NEW.sort_order FROM public.rpl_centers;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


SET default_table_access_method = heap;

--
-- Name: beginner_cards; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.beginner_cards (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    icon text,
    color text,
    slug text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: cities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    district_id uuid,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: course_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.course_types (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: districts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.districts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    division_id uuid,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: divisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.divisions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: featured_slides; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.featured_slides (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    category text NOT NULL,
    category_color text,
    gradient text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: free_course_cities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_cities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    district_id uuid,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: free_course_details; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_details (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id uuid,
    course_name text NOT NULL,
    duration text,
    seats text,
    requirements text[],
    status text,
    fee text,
    others text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    sector text,
    display_name text,
    original_course_name text
);


--
-- Name: free_course_districts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_districts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: free_course_emails; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_emails (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id uuid,
    email text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: free_course_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_images (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id uuid,
    image_url text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: free_course_institute_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_institute_types (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: free_course_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id uuid,
    course_name text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: free_course_phones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_phones (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id uuid,
    phone text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: free_course_sector_courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_sector_courses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    sector_id uuid,
    name text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text,
    name_bn text
);


--
-- Name: free_course_sectors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_sectors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text,
    name_bn text
);


--
-- Name: free_course_source_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_source_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id uuid,
    source_link text NOT NULL,
    sort_order integer DEFAULT 1,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: free_course_websites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_course_websites (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    course_id uuid,
    website text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: free_courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.free_courses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    institute text NOT NULL,
    district text NOT NULL,
    division text NOT NULL,
    address text NOT NULL,
    full_address text,
    start_date text,
    end_date text,
    phone text,
    email text,
    website text,
    facebook text,
    verified boolean DEFAULT false,
    additional_dates text,
    age_limit text,
    city text,
    is_featured boolean DEFAULT false,
    is_latest boolean DEFAULT false,
    is_ending_soon boolean DEFAULT false,
    circular_source text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    code text,
    institute_type text,
    source_link text,
    is_visible boolean DEFAULT true,
    additional_info text,
    sort_order integer
);


--
-- Name: institute_batches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institute_batches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    institute_id uuid,
    batch_name text NOT NULL,
    notice_title text,
    start_date text,
    application_deadline text,
    stipend_available boolean DEFAULT false,
    stipend_amount_per_day integer,
    seat_total integer,
    shift text,
    circular_image_url text,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: institute_courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institute_courses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    institute_id uuid,
    name text NOT NULL,
    duration_label text,
    fee_total text DEFAULT 0,
    education_requirement text,
    certificate_authority text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    sector text,
    display_name text,
    original_course_name text
);


--
-- Name: institute_cover_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institute_cover_images (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    institute_id uuid,
    image_url text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: institute_emails; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institute_emails (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    institute_id uuid,
    email text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: institute_phones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institute_phones (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    institute_id uuid,
    phone text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: institute_photos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institute_photos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    institute_id uuid,
    image_url text NOT NULL,
    caption text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: institute_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institute_types (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: institute_updates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institute_updates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    institute_id uuid,
    title text NOT NULL,
    description text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: institute_websites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institute_websites (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    institute_id uuid,
    website text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: institutes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institutes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    type text,
    district text NOT NULL,
    division text NOT NULL,
    area text,
    address text NOT NULL,
    phone text,
    email text,
    website text,
    logo_url text,
    cover_image_url text,
    description text,
    parent_organization text,
    bteb_approved boolean DEFAULT false,
    bteb_code text,
    bteb_approval_text text,
    nsda_approved boolean DEFAULT false,
    nsda_center_id text,
    nsda_approval_text text,
    rpl_assessment_center boolean DEFAULT false,
    other_approval boolean DEFAULT false,
    other_approval_text text,
    is_verified boolean DEFAULT false,
    is_featured boolean DEFAULT false,
    is_popular boolean DEFAULT false,
    has_free_course boolean DEFAULT false,
    has_paid_course boolean DEFAULT false,
    has_admission boolean DEFAULT false,
    has_rpl_batch boolean DEFAULT false,
    has_evening_batch boolean DEFAULT false,
    has_online_batch boolean DEFAULT false,
    status text DEFAULT 'running'::text,
    facilities_note text,
    last_updated text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    rpl_assessment_center_text text,
    has_batch_closing_soon boolean DEFAULT false,
    sector text,
    sort_order integer,
    is_visible boolean DEFAULT true
);


--
-- Name: job_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_categories (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    title_bn text NOT NULL,
    icon text NOT NULL,
    header_color text NOT NULL,
    sort_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    slug text,
    meta_title text,
    meta_description text,
    meta_keywords text,
    og_image text,
    og_image_alt text
);


--
-- Name: job_media; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_media (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_id uuid NOT NULL,
    type text NOT NULL,
    url text NOT NULL,
    thumbnail_url text,
    title text,
    duration text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    alt_text text,
    CONSTRAINT job_media_type_check CHECK ((type = ANY (ARRAY['image'::text, 'video'::text, 'youtube'::text, 'facebook'::text, 'vimeo'::text, 'other'::text])))
);


--
-- Name: job_roadmap_sections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_roadmap_sections (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_id uuid NOT NULL,
    section_type text NOT NULL,
    blocks jsonb DEFAULT '[]'::jsonb NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT job_roadmap_sections_section_type_check CHECK ((section_type = ANY (ARRAY['job_overview'::text, 'requirements'::text, 'industry_work'::text, 'scope_income'::text, 'career_path'::text])))
);


--
-- Name: job_sub_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.job_sub_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_id uuid,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.jobs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category_id uuid,
    title text NOT NULL,
    title_bn text,
    description text,
    sort_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    slug text,
    bangla_line text,
    meta_title text,
    meta_description text,
    meta_keywords text,
    og_image text,
    og_image_alt text
);


--
-- Name: news_ticker; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.news_ticker (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    headline text NOT NULL,
    link text,
    is_active boolean DEFAULT true,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: popular_skills; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.popular_skills (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    icon text,
    skill_id text,
    course_type_mapping text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    course_filter_value text
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    email text,
    full_name text,
    avatar_url text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: reported_issues; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reported_issues (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    entity_type text NOT NULL,
    entity_id text NOT NULL,
    entity_name text NOT NULL,
    message text NOT NULL,
    reporter_name text,
    reporter_email text,
    status text DEFAULT 'pending'::text,
    admin_notes text,
    is_read boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    resolved_at timestamp with time zone,
    resolved_by uuid
);


--
-- Name: rpl_center_courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_center_courses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rpl_center_id uuid,
    course_name text NOT NULL,
    level text,
    batch_no text,
    seats text,
    fee text,
    application_start text,
    application_end text,
    orientation_date text,
    assessment_date text,
    status text DEFAULT 'open'::text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    sector text,
    display_name text,
    original_course_name text
);


--
-- Name: rpl_center_emails; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_center_emails (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rpl_center_id uuid,
    email text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: rpl_center_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_center_images (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    center_id uuid NOT NULL,
    image_url text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: rpl_center_phones; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_center_phones (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rpl_center_id uuid,
    phone text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: rpl_center_source_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_center_source_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rpl_center_id uuid,
    source_link text NOT NULL,
    sort_order integer DEFAULT 1,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: rpl_center_trades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_center_trades (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rpl_center_id uuid,
    trade_name text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: rpl_center_websites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_center_websites (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rpl_center_id uuid,
    website text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: rpl_centers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_centers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    type text NOT NULL,
    authority text NOT NULL,
    name text NOT NULL,
    code text,
    provider text NOT NULL,
    location text NOT NULL,
    area text,
    district text NOT NULL,
    division text NOT NULL,
    full_address text NOT NULL,
    institution_type text,
    project text,
    image_url text,
    level text,
    application_start text,
    application_end text,
    assessment_date text,
    orientation_date text,
    duration text,
    fee text,
    assessment_fee text,
    batch_no text,
    seats text,
    seats_remaining integer,
    description text,
    is_featured boolean DEFAULT false,
    is_latest boolean DEFAULT false,
    is_ending_soon boolean DEFAULT false,
    circular_source text,
    additional_info text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    sector text,
    is_visible boolean DEFAULT true,
    website text,
    source_link text,
    sort_order integer,
    show_limited_seats boolean DEFAULT false
);


--
-- Name: rpl_cities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_cities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    district_id uuid,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: rpl_districts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_districts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: rpl_institution_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_institution_types (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: rpl_sector_courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_sector_courses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    sector_id uuid,
    name text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text,
    name_bn text
);


--
-- Name: rpl_sectors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_sectors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text,
    name_bn text
);


--
-- Name: rpl_trades; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_trades (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    trade_filter_value text,
    icon text
);


--
-- Name: rpl_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rpl_types (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: sector_courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sector_courses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    sector_id uuid,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: sectors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sectors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    name_bn text NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    slug text
);


--
-- Name: skill_hubs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.skill_hubs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    hub_id text NOT NULL,
    title text NOT NULL,
    title_bn text NOT NULL,
    color text,
    gradient text,
    icon text,
    filters text[],
    featured_title text,
    featured_description text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    role public.app_role NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: beginner_cards beginner_cards_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.beginner_cards
    ADD CONSTRAINT beginner_cards_pkey PRIMARY KEY (id);


--
-- Name: beginner_cards beginner_cards_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.beginner_cards
    ADD CONSTRAINT beginner_cards_slug_key UNIQUE (slug);


--
-- Name: cities cities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cities
    ADD CONSTRAINT cities_pkey PRIMARY KEY (id);


--
-- Name: course_types course_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.course_types
    ADD CONSTRAINT course_types_pkey PRIMARY KEY (id);


--
-- Name: districts districts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.districts
    ADD CONSTRAINT districts_pkey PRIMARY KEY (id);


--
-- Name: divisions divisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.divisions
    ADD CONSTRAINT divisions_pkey PRIMARY KEY (id);


--
-- Name: featured_slides featured_slides_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.featured_slides
    ADD CONSTRAINT featured_slides_pkey PRIMARY KEY (id);


--
-- Name: free_course_cities free_course_cities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_cities
    ADD CONSTRAINT free_course_cities_pkey PRIMARY KEY (id);


--
-- Name: free_course_details free_course_details_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_details
    ADD CONSTRAINT free_course_details_pkey PRIMARY KEY (id);


--
-- Name: free_course_districts free_course_districts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_districts
    ADD CONSTRAINT free_course_districts_pkey PRIMARY KEY (id);


--
-- Name: free_course_emails free_course_emails_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_emails
    ADD CONSTRAINT free_course_emails_pkey PRIMARY KEY (id);


--
-- Name: free_course_images free_course_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_images
    ADD CONSTRAINT free_course_images_pkey PRIMARY KEY (id);


--
-- Name: free_course_institute_types free_course_institute_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_institute_types
    ADD CONSTRAINT free_course_institute_types_pkey PRIMARY KEY (id);


--
-- Name: free_course_items free_course_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_items
    ADD CONSTRAINT free_course_items_pkey PRIMARY KEY (id);


--
-- Name: free_course_phones free_course_phones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_phones
    ADD CONSTRAINT free_course_phones_pkey PRIMARY KEY (id);


--
-- Name: free_course_sector_courses free_course_sector_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_sector_courses
    ADD CONSTRAINT free_course_sector_courses_pkey PRIMARY KEY (id);


--
-- Name: free_course_sectors free_course_sectors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_sectors
    ADD CONSTRAINT free_course_sectors_pkey PRIMARY KEY (id);


--
-- Name: free_course_source_links free_course_source_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_source_links
    ADD CONSTRAINT free_course_source_links_pkey PRIMARY KEY (id);


--
-- Name: free_course_websites free_course_websites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_websites
    ADD CONSTRAINT free_course_websites_pkey PRIMARY KEY (id);


--
-- Name: free_courses free_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_courses
    ADD CONSTRAINT free_courses_pkey PRIMARY KEY (id);


--
-- Name: institute_batches institute_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_batches
    ADD CONSTRAINT institute_batches_pkey PRIMARY KEY (id);


--
-- Name: institute_courses institute_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_courses
    ADD CONSTRAINT institute_courses_pkey PRIMARY KEY (id);


--
-- Name: institute_cover_images institute_cover_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_cover_images
    ADD CONSTRAINT institute_cover_images_pkey PRIMARY KEY (id);


--
-- Name: institute_emails institute_emails_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_emails
    ADD CONSTRAINT institute_emails_pkey PRIMARY KEY (id);


--
-- Name: institute_phones institute_phones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_phones
    ADD CONSTRAINT institute_phones_pkey PRIMARY KEY (id);


--
-- Name: institute_photos institute_photos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_photos
    ADD CONSTRAINT institute_photos_pkey PRIMARY KEY (id);


--
-- Name: institute_types institute_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_types
    ADD CONSTRAINT institute_types_pkey PRIMARY KEY (id);


--
-- Name: institute_updates institute_updates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_updates
    ADD CONSTRAINT institute_updates_pkey PRIMARY KEY (id);


--
-- Name: institute_websites institute_websites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_websites
    ADD CONSTRAINT institute_websites_pkey PRIMARY KEY (id);


--
-- Name: institutes institutes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institutes
    ADD CONSTRAINT institutes_pkey PRIMARY KEY (id);


--
-- Name: job_categories job_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_categories
    ADD CONSTRAINT job_categories_pkey PRIMARY KEY (id);


--
-- Name: job_categories job_categories_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_categories
    ADD CONSTRAINT job_categories_slug_key UNIQUE (slug);


--
-- Name: job_media job_media_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_media
    ADD CONSTRAINT job_media_pkey PRIMARY KEY (id);


--
-- Name: job_roadmap_sections job_roadmap_sections_job_id_section_type_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_roadmap_sections
    ADD CONSTRAINT job_roadmap_sections_job_id_section_type_key UNIQUE (job_id, section_type);


--
-- Name: job_roadmap_sections job_roadmap_sections_job_section_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_roadmap_sections
    ADD CONSTRAINT job_roadmap_sections_job_section_unique UNIQUE (job_id, section_type);


--
-- Name: job_roadmap_sections job_roadmap_sections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_roadmap_sections
    ADD CONSTRAINT job_roadmap_sections_pkey PRIMARY KEY (id);


--
-- Name: job_sub_roles job_sub_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_sub_roles
    ADD CONSTRAINT job_sub_roles_pkey PRIMARY KEY (id);


--
-- Name: jobs jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_pkey PRIMARY KEY (id);


--
-- Name: news_ticker news_ticker_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.news_ticker
    ADD CONSTRAINT news_ticker_pkey PRIMARY KEY (id);


--
-- Name: popular_skills popular_skills_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.popular_skills
    ADD CONSTRAINT popular_skills_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: reported_issues reported_issues_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reported_issues
    ADD CONSTRAINT reported_issues_pkey PRIMARY KEY (id);


--
-- Name: rpl_center_courses rpl_center_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_courses
    ADD CONSTRAINT rpl_center_courses_pkey PRIMARY KEY (id);


--
-- Name: rpl_center_emails rpl_center_emails_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_emails
    ADD CONSTRAINT rpl_center_emails_pkey PRIMARY KEY (id);


--
-- Name: rpl_center_images rpl_center_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_images
    ADD CONSTRAINT rpl_center_images_pkey PRIMARY KEY (id);


--
-- Name: rpl_center_phones rpl_center_phones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_phones
    ADD CONSTRAINT rpl_center_phones_pkey PRIMARY KEY (id);


--
-- Name: rpl_center_source_links rpl_center_source_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_source_links
    ADD CONSTRAINT rpl_center_source_links_pkey PRIMARY KEY (id);


--
-- Name: rpl_center_trades rpl_center_trades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_trades
    ADD CONSTRAINT rpl_center_trades_pkey PRIMARY KEY (id);


--
-- Name: rpl_center_websites rpl_center_websites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_websites
    ADD CONSTRAINT rpl_center_websites_pkey PRIMARY KEY (id);


--
-- Name: rpl_centers rpl_centers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_centers
    ADD CONSTRAINT rpl_centers_pkey PRIMARY KEY (id);


--
-- Name: rpl_cities rpl_cities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_cities
    ADD CONSTRAINT rpl_cities_pkey PRIMARY KEY (id);


--
-- Name: rpl_districts rpl_districts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_districts
    ADD CONSTRAINT rpl_districts_pkey PRIMARY KEY (id);


--
-- Name: rpl_institution_types rpl_institution_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_institution_types
    ADD CONSTRAINT rpl_institution_types_pkey PRIMARY KEY (id);


--
-- Name: rpl_sector_courses rpl_sector_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_sector_courses
    ADD CONSTRAINT rpl_sector_courses_pkey PRIMARY KEY (id);


--
-- Name: rpl_sectors rpl_sectors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_sectors
    ADD CONSTRAINT rpl_sectors_pkey PRIMARY KEY (id);


--
-- Name: rpl_trades rpl_trades_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_trades
    ADD CONSTRAINT rpl_trades_pkey PRIMARY KEY (id);


--
-- Name: rpl_types rpl_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_types
    ADD CONSTRAINT rpl_types_pkey PRIMARY KEY (id);


--
-- Name: sector_courses sector_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sector_courses
    ADD CONSTRAINT sector_courses_pkey PRIMARY KEY (id);


--
-- Name: sectors sectors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sectors
    ADD CONSTRAINT sectors_pkey PRIMARY KEY (id);


--
-- Name: skill_hubs skill_hubs_hub_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skill_hubs
    ADD CONSTRAINT skill_hubs_hub_id_key UNIQUE (hub_id);


--
-- Name: skill_hubs skill_hubs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.skill_hubs
    ADD CONSTRAINT skill_hubs_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);


--
-- Name: idx_cities_district; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_cities_district ON public.cities USING btree (district_id);


--
-- Name: idx_districts_division; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_districts_division ON public.districts USING btree (division_id);


--
-- Name: idx_free_course_details_course; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_free_course_details_course ON public.free_course_details USING btree (course_id);


--
-- Name: idx_free_course_images_course; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_free_course_images_course ON public.free_course_images USING btree (course_id);


--
-- Name: idx_free_course_items_course; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_free_course_items_course ON public.free_course_items USING btree (course_id);


--
-- Name: idx_free_courses_district; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_free_courses_district ON public.free_courses USING btree (district);


--
-- Name: idx_free_courses_division; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_free_courses_division ON public.free_courses USING btree (division);


--
-- Name: idx_institute_batches_institute; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_institute_batches_institute ON public.institute_batches USING btree (institute_id);


--
-- Name: idx_institute_courses_institute; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_institute_courses_institute ON public.institute_courses USING btree (institute_id);


--
-- Name: idx_institute_updates_institute; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_institute_updates_institute ON public.institute_updates USING btree (institute_id);


--
-- Name: idx_institutes_district; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_institutes_district ON public.institutes USING btree (district);


--
-- Name: idx_institutes_division; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_institutes_division ON public.institutes USING btree (division);


--
-- Name: idx_job_sub_roles_job; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_job_sub_roles_job ON public.job_sub_roles USING btree (job_id);


--
-- Name: idx_jobs_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_jobs_category ON public.jobs USING btree (category_id);


--
-- Name: idx_jobs_category_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_jobs_category_slug ON public.jobs USING btree (category_id, slug);


--
-- Name: idx_rpl_center_courses_center_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rpl_center_courses_center_id ON public.rpl_center_courses USING btree (rpl_center_id);


--
-- Name: idx_rpl_center_images_center_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rpl_center_images_center_id ON public.rpl_center_images USING btree (center_id);


--
-- Name: idx_rpl_center_images_sort_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rpl_center_images_sort_order ON public.rpl_center_images USING btree (sort_order);


--
-- Name: idx_rpl_center_phones_center; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rpl_center_phones_center ON public.rpl_center_phones USING btree (rpl_center_id);


--
-- Name: idx_rpl_center_trades_center; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rpl_center_trades_center ON public.rpl_center_trades USING btree (rpl_center_id);


--
-- Name: idx_rpl_centers_district; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rpl_centers_district ON public.rpl_centers USING btree (district);


--
-- Name: idx_rpl_centers_division; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rpl_centers_division ON public.rpl_centers USING btree (division);


--
-- Name: idx_sector_courses_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_sector_courses_sector_id ON public.sector_courses USING btree (sector_id);


--
-- Name: job_categories set_job_category_sort_order_trigger; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_job_category_sort_order_trigger BEFORE INSERT ON public.job_categories FOR EACH ROW EXECUTE FUNCTION public.set_job_category_sort_order();


--
-- Name: jobs set_job_sort_order_trigger; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_job_sort_order_trigger BEFORE INSERT ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.set_job_sort_order();


--
-- Name: free_courses trigger_reorder_free_courses; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_reorder_free_courses AFTER DELETE ON public.free_courses FOR EACH STATEMENT EXECUTE FUNCTION public.reorder_free_courses_after_delete();


--
-- Name: institutes trigger_reorder_institutes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_reorder_institutes AFTER DELETE ON public.institutes FOR EACH STATEMENT EXECUTE FUNCTION public.reorder_institutes_after_delete();


--
-- Name: rpl_centers trigger_reorder_rpl_centers; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_reorder_rpl_centers AFTER DELETE ON public.rpl_centers FOR EACH STATEMENT EXECUTE FUNCTION public.reorder_rpl_centers_after_delete();


--
-- Name: free_courses trigger_set_free_course_sort_order; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_set_free_course_sort_order BEFORE INSERT ON public.free_courses FOR EACH ROW EXECUTE FUNCTION public.set_free_course_sort_order();


--
-- Name: institutes trigger_set_institute_sort_order; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_set_institute_sort_order BEFORE INSERT ON public.institutes FOR EACH ROW EXECUTE FUNCTION public.set_institute_sort_order();


--
-- Name: rpl_centers trigger_set_rpl_center_sort_order; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trigger_set_rpl_center_sort_order BEFORE INSERT ON public.rpl_centers FOR EACH ROW EXECUTE FUNCTION public.set_rpl_center_sort_order();


--
-- Name: free_courses update_free_courses_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_free_courses_updated_at BEFORE UPDATE ON public.free_courses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: institutes update_institutes_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_institutes_updated_at BEFORE UPDATE ON public.institutes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: job_categories update_job_categories_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_job_categories_updated_at BEFORE UPDATE ON public.job_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: job_roadmap_sections update_job_roadmap_sections_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_job_roadmap_sections_updated_at BEFORE UPDATE ON public.job_roadmap_sections FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: jobs update_jobs_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: profiles update_profiles_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: reported_issues update_reported_issues_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_reported_issues_updated_at BEFORE UPDATE ON public.reported_issues FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: rpl_centers update_rpl_centers_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_rpl_centers_updated_at BEFORE UPDATE ON public.rpl_centers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: skill_hubs update_skill_hubs_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_skill_hubs_updated_at BEFORE UPDATE ON public.skill_hubs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: cities cities_district_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cities
    ADD CONSTRAINT cities_district_id_fkey FOREIGN KEY (district_id) REFERENCES public.districts(id) ON DELETE CASCADE;


--
-- Name: districts districts_division_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.districts
    ADD CONSTRAINT districts_division_id_fkey FOREIGN KEY (division_id) REFERENCES public.divisions(id) ON DELETE CASCADE;


--
-- Name: free_course_cities free_course_cities_district_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_cities
    ADD CONSTRAINT free_course_cities_district_id_fkey FOREIGN KEY (district_id) REFERENCES public.free_course_districts(id) ON DELETE CASCADE;


--
-- Name: free_course_details free_course_details_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_details
    ADD CONSTRAINT free_course_details_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.free_courses(id) ON DELETE CASCADE;


--
-- Name: free_course_emails free_course_emails_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_emails
    ADD CONSTRAINT free_course_emails_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.free_courses(id) ON DELETE CASCADE;


--
-- Name: free_course_images free_course_images_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_images
    ADD CONSTRAINT free_course_images_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.free_courses(id) ON DELETE CASCADE;


--
-- Name: free_course_items free_course_items_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_items
    ADD CONSTRAINT free_course_items_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.free_courses(id) ON DELETE CASCADE;


--
-- Name: free_course_phones free_course_phones_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_phones
    ADD CONSTRAINT free_course_phones_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.free_courses(id) ON DELETE CASCADE;


--
-- Name: free_course_sector_courses free_course_sector_courses_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_sector_courses
    ADD CONSTRAINT free_course_sector_courses_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.free_course_sectors(id) ON DELETE CASCADE;


--
-- Name: free_course_source_links free_course_source_links_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_source_links
    ADD CONSTRAINT free_course_source_links_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.free_courses(id) ON DELETE CASCADE;


--
-- Name: free_course_websites free_course_websites_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.free_course_websites
    ADD CONSTRAINT free_course_websites_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.free_courses(id) ON DELETE CASCADE;


--
-- Name: institute_batches institute_batches_institute_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_batches
    ADD CONSTRAINT institute_batches_institute_id_fkey FOREIGN KEY (institute_id) REFERENCES public.institutes(id) ON DELETE CASCADE;


--
-- Name: institute_courses institute_courses_institute_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_courses
    ADD CONSTRAINT institute_courses_institute_id_fkey FOREIGN KEY (institute_id) REFERENCES public.institutes(id) ON DELETE CASCADE;


--
-- Name: institute_cover_images institute_cover_images_institute_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_cover_images
    ADD CONSTRAINT institute_cover_images_institute_id_fkey FOREIGN KEY (institute_id) REFERENCES public.institutes(id) ON DELETE CASCADE;


--
-- Name: institute_emails institute_emails_institute_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_emails
    ADD CONSTRAINT institute_emails_institute_id_fkey FOREIGN KEY (institute_id) REFERENCES public.institutes(id) ON DELETE CASCADE;


--
-- Name: institute_phones institute_phones_institute_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_phones
    ADD CONSTRAINT institute_phones_institute_id_fkey FOREIGN KEY (institute_id) REFERENCES public.institutes(id) ON DELETE CASCADE;


--
-- Name: institute_photos institute_photos_institute_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_photos
    ADD CONSTRAINT institute_photos_institute_id_fkey FOREIGN KEY (institute_id) REFERENCES public.institutes(id) ON DELETE CASCADE;


--
-- Name: institute_updates institute_updates_institute_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_updates
    ADD CONSTRAINT institute_updates_institute_id_fkey FOREIGN KEY (institute_id) REFERENCES public.institutes(id) ON DELETE CASCADE;


--
-- Name: institute_websites institute_websites_institute_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institute_websites
    ADD CONSTRAINT institute_websites_institute_id_fkey FOREIGN KEY (institute_id) REFERENCES public.institutes(id) ON DELETE CASCADE;


--
-- Name: job_media job_media_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_media
    ADD CONSTRAINT job_media_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- Name: job_roadmap_sections job_roadmap_sections_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_roadmap_sections
    ADD CONSTRAINT job_roadmap_sections_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- Name: job_sub_roles job_sub_roles_job_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.job_sub_roles
    ADD CONSTRAINT job_sub_roles_job_id_fkey FOREIGN KEY (job_id) REFERENCES public.jobs(id) ON DELETE CASCADE;


--
-- Name: jobs jobs_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.jobs
    ADD CONSTRAINT jobs_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.job_categories(id) ON DELETE CASCADE;


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: rpl_center_courses rpl_center_courses_rpl_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_courses
    ADD CONSTRAINT rpl_center_courses_rpl_center_id_fkey FOREIGN KEY (rpl_center_id) REFERENCES public.rpl_centers(id) ON DELETE CASCADE;


--
-- Name: rpl_center_emails rpl_center_emails_rpl_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_emails
    ADD CONSTRAINT rpl_center_emails_rpl_center_id_fkey FOREIGN KEY (rpl_center_id) REFERENCES public.rpl_centers(id) ON DELETE CASCADE;


--
-- Name: rpl_center_images rpl_center_images_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_images
    ADD CONSTRAINT rpl_center_images_center_id_fkey FOREIGN KEY (center_id) REFERENCES public.rpl_centers(id) ON DELETE CASCADE;


--
-- Name: rpl_center_phones rpl_center_phones_rpl_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_phones
    ADD CONSTRAINT rpl_center_phones_rpl_center_id_fkey FOREIGN KEY (rpl_center_id) REFERENCES public.rpl_centers(id) ON DELETE CASCADE;


--
-- Name: rpl_center_source_links rpl_center_source_links_rpl_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_source_links
    ADD CONSTRAINT rpl_center_source_links_rpl_center_id_fkey FOREIGN KEY (rpl_center_id) REFERENCES public.rpl_centers(id) ON DELETE CASCADE;


--
-- Name: rpl_center_trades rpl_center_trades_rpl_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_trades
    ADD CONSTRAINT rpl_center_trades_rpl_center_id_fkey FOREIGN KEY (rpl_center_id) REFERENCES public.rpl_centers(id) ON DELETE CASCADE;


--
-- Name: rpl_center_websites rpl_center_websites_rpl_center_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_center_websites
    ADD CONSTRAINT rpl_center_websites_rpl_center_id_fkey FOREIGN KEY (rpl_center_id) REFERENCES public.rpl_centers(id) ON DELETE CASCADE;


--
-- Name: rpl_cities rpl_cities_district_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_cities
    ADD CONSTRAINT rpl_cities_district_id_fkey FOREIGN KEY (district_id) REFERENCES public.rpl_districts(id) ON DELETE CASCADE;


--
-- Name: rpl_sector_courses rpl_sector_courses_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rpl_sector_courses
    ADD CONSTRAINT rpl_sector_courses_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.rpl_sectors(id) ON DELETE CASCADE;


--
-- Name: sector_courses sector_courses_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sector_courses
    ADD CONSTRAINT sector_courses_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id) ON DELETE CASCADE;


--
-- Name: user_roles user_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: free_course_institute_types Admin can delete free_course_institute_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can delete free_course_institute_types" ON public.free_course_institute_types FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_websites Admin can delete free_course_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can delete free_course_websites" ON public.free_course_websites FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_websites Admin can delete institute_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can delete institute_websites" ON public.institute_websites FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_images Admin can delete rpl_center_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can delete rpl_center_images" ON public.rpl_center_images FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_websites Admin can delete rpl_center_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can delete rpl_center_websites" ON public.rpl_center_websites FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_institute_types Admin can insert free_course_institute_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can insert free_course_institute_types" ON public.free_course_institute_types FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_websites Admin can insert free_course_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can insert free_course_websites" ON public.free_course_websites FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_websites Admin can insert institute_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can insert institute_websites" ON public.institute_websites FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_images Admin can insert rpl_center_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can insert rpl_center_images" ON public.rpl_center_images FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_websites Admin can insert rpl_center_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can insert rpl_center_websites" ON public.rpl_center_websites FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_institute_types Admin can update free_course_institute_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can update free_course_institute_types" ON public.free_course_institute_types FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_websites Admin can update free_course_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can update free_course_websites" ON public.free_course_websites FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_websites Admin can update institute_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can update institute_websites" ON public.institute_websites FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_images Admin can update rpl_center_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can update rpl_center_images" ON public.rpl_center_images FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_websites Admin can update rpl_center_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admin can update rpl_center_websites" ON public.rpl_center_websites FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: beginner_cards Admins can delete beginner_cards; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete beginner_cards" ON public.beginner_cards FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: cities Admins can delete cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete cities" ON public.cities FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: course_types Admins can delete course_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete course_types" ON public.course_types FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: districts Admins can delete districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete districts" ON public.districts FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: divisions Admins can delete divisions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete divisions" ON public.divisions FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: featured_slides Admins can delete featured_slides; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete featured_slides" ON public.featured_slides FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_cities Admins can delete free_course_cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_cities" ON public.free_course_cities FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_details Admins can delete free_course_details; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_details" ON public.free_course_details FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_districts Admins can delete free_course_districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_districts" ON public.free_course_districts FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_emails Admins can delete free_course_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_emails" ON public.free_course_emails FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_images Admins can delete free_course_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_images" ON public.free_course_images FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_items Admins can delete free_course_items; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_items" ON public.free_course_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_phones Admins can delete free_course_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_phones" ON public.free_course_phones FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_sector_courses Admins can delete free_course_sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_sector_courses" ON public.free_course_sector_courses FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_sectors Admins can delete free_course_sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_sectors" ON public.free_course_sectors FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_source_links Admins can delete free_course_source_links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_course_source_links" ON public.free_course_source_links FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_courses Admins can delete free_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete free_courses" ON public.free_courses FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_batches Admins can delete institute_batches; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete institute_batches" ON public.institute_batches FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_courses Admins can delete institute_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete institute_courses" ON public.institute_courses FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_cover_images Admins can delete institute_cover_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete institute_cover_images" ON public.institute_cover_images FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_emails Admins can delete institute_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete institute_emails" ON public.institute_emails FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_phones Admins can delete institute_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete institute_phones" ON public.institute_phones FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_photos Admins can delete institute_photos; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete institute_photos" ON public.institute_photos FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_types Admins can delete institute_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete institute_types" ON public.institute_types FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_updates Admins can delete institute_updates; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete institute_updates" ON public.institute_updates FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institutes Admins can delete institutes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete institutes" ON public.institutes FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_categories Admins can delete job_categories; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete job_categories" ON public.job_categories FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_media Admins can delete job_media; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete job_media" ON public.job_media FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_roadmap_sections Admins can delete job_roadmap_sections; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete job_roadmap_sections" ON public.job_roadmap_sections FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_sub_roles Admins can delete job_sub_roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete job_sub_roles" ON public.job_sub_roles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: jobs Admins can delete jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete jobs" ON public.jobs FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: news_ticker Admins can delete news_ticker; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete news_ticker" ON public.news_ticker FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: popular_skills Admins can delete popular_skills; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete popular_skills" ON public.popular_skills FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: reported_issues Admins can delete reported_issues; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete reported_issues" ON public.reported_issues FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_roles Admins can delete roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete roles" ON public.user_roles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_courses Admins can delete rpl_center_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_center_courses" ON public.rpl_center_courses FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_emails Admins can delete rpl_center_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_center_emails" ON public.rpl_center_emails FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_phones Admins can delete rpl_center_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_center_phones" ON public.rpl_center_phones FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_source_links Admins can delete rpl_center_source_links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_center_source_links" ON public.rpl_center_source_links FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_trades Admins can delete rpl_center_trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_center_trades" ON public.rpl_center_trades FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_centers Admins can delete rpl_centers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_centers" ON public.rpl_centers FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_cities Admins can delete rpl_cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_cities" ON public.rpl_cities FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_districts Admins can delete rpl_districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_districts" ON public.rpl_districts FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_institution_types Admins can delete rpl_institution_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_institution_types" ON public.rpl_institution_types FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_sector_courses Admins can delete rpl_sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_sector_courses" ON public.rpl_sector_courses FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_sectors Admins can delete rpl_sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_sectors" ON public.rpl_sectors FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_trades Admins can delete rpl_trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_trades" ON public.rpl_trades FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_types Admins can delete rpl_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete rpl_types" ON public.rpl_types FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: sector_courses Admins can delete sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete sector_courses" ON public.sector_courses FOR DELETE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: sectors Admins can delete sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete sectors" ON public.sectors FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: skill_hubs Admins can delete skill_hubs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete skill_hubs" ON public.skill_hubs FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: beginner_cards Admins can insert beginner_cards; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert beginner_cards" ON public.beginner_cards FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: cities Admins can insert cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert cities" ON public.cities FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: course_types Admins can insert course_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert course_types" ON public.course_types FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: districts Admins can insert districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert districts" ON public.districts FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: divisions Admins can insert divisions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert divisions" ON public.divisions FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: featured_slides Admins can insert featured_slides; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert featured_slides" ON public.featured_slides FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_cities Admins can insert free_course_cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_cities" ON public.free_course_cities FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_details Admins can insert free_course_details; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_details" ON public.free_course_details FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_districts Admins can insert free_course_districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_districts" ON public.free_course_districts FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_emails Admins can insert free_course_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_emails" ON public.free_course_emails FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_images Admins can insert free_course_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_images" ON public.free_course_images FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_items Admins can insert free_course_items; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_items" ON public.free_course_items FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_phones Admins can insert free_course_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_phones" ON public.free_course_phones FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_sector_courses Admins can insert free_course_sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_sector_courses" ON public.free_course_sector_courses FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_sectors Admins can insert free_course_sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_sectors" ON public.free_course_sectors FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_source_links Admins can insert free_course_source_links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_course_source_links" ON public.free_course_source_links FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_courses Admins can insert free_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert free_courses" ON public.free_courses FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_batches Admins can insert institute_batches; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert institute_batches" ON public.institute_batches FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_courses Admins can insert institute_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert institute_courses" ON public.institute_courses FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_cover_images Admins can insert institute_cover_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert institute_cover_images" ON public.institute_cover_images FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_emails Admins can insert institute_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert institute_emails" ON public.institute_emails FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_phones Admins can insert institute_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert institute_phones" ON public.institute_phones FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_photos Admins can insert institute_photos; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert institute_photos" ON public.institute_photos FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_types Admins can insert institute_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert institute_types" ON public.institute_types FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_updates Admins can insert institute_updates; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert institute_updates" ON public.institute_updates FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institutes Admins can insert institutes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert institutes" ON public.institutes FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_categories Admins can insert job_categories; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert job_categories" ON public.job_categories FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_media Admins can insert job_media; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert job_media" ON public.job_media FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_roadmap_sections Admins can insert job_roadmap_sections; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert job_roadmap_sections" ON public.job_roadmap_sections FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_sub_roles Admins can insert job_sub_roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert job_sub_roles" ON public.job_sub_roles FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: jobs Admins can insert jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert jobs" ON public.jobs FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: news_ticker Admins can insert news_ticker; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert news_ticker" ON public.news_ticker FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: popular_skills Admins can insert popular_skills; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert popular_skills" ON public.popular_skills FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_roles Admins can insert roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_courses Admins can insert rpl_center_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_center_courses" ON public.rpl_center_courses FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_emails Admins can insert rpl_center_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_center_emails" ON public.rpl_center_emails FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_phones Admins can insert rpl_center_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_center_phones" ON public.rpl_center_phones FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_source_links Admins can insert rpl_center_source_links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_center_source_links" ON public.rpl_center_source_links FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_trades Admins can insert rpl_center_trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_center_trades" ON public.rpl_center_trades FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_centers Admins can insert rpl_centers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_centers" ON public.rpl_centers FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_cities Admins can insert rpl_cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_cities" ON public.rpl_cities FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_districts Admins can insert rpl_districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_districts" ON public.rpl_districts FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_institution_types Admins can insert rpl_institution_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_institution_types" ON public.rpl_institution_types FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_sector_courses Admins can insert rpl_sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_sector_courses" ON public.rpl_sector_courses FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_sectors Admins can insert rpl_sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_sectors" ON public.rpl_sectors FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_trades Admins can insert rpl_trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_trades" ON public.rpl_trades FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_types Admins can insert rpl_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert rpl_types" ON public.rpl_types FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: sector_courses Admins can insert sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert sector_courses" ON public.sector_courses FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: sectors Admins can insert sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert sectors" ON public.sectors FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: skill_hubs Admins can insert skill_hubs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can insert skill_hubs" ON public.skill_hubs FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: beginner_cards Admins can update beginner_cards; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update beginner_cards" ON public.beginner_cards FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: cities Admins can update cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update cities" ON public.cities FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: course_types Admins can update course_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update course_types" ON public.course_types FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: districts Admins can update districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update districts" ON public.districts FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: divisions Admins can update divisions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update divisions" ON public.divisions FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: featured_slides Admins can update featured_slides; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update featured_slides" ON public.featured_slides FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_cities Admins can update free_course_cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_cities" ON public.free_course_cities FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_details Admins can update free_course_details; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_details" ON public.free_course_details FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_districts Admins can update free_course_districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_districts" ON public.free_course_districts FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_emails Admins can update free_course_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_emails" ON public.free_course_emails FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_images Admins can update free_course_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_images" ON public.free_course_images FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_items Admins can update free_course_items; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_items" ON public.free_course_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_phones Admins can update free_course_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_phones" ON public.free_course_phones FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_sector_courses Admins can update free_course_sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_sector_courses" ON public.free_course_sector_courses FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_sectors Admins can update free_course_sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_sectors" ON public.free_course_sectors FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_course_source_links Admins can update free_course_source_links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_course_source_links" ON public.free_course_source_links FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: free_courses Admins can update free_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update free_courses" ON public.free_courses FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_batches Admins can update institute_batches; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update institute_batches" ON public.institute_batches FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_courses Admins can update institute_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update institute_courses" ON public.institute_courses FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_cover_images Admins can update institute_cover_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update institute_cover_images" ON public.institute_cover_images FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_emails Admins can update institute_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update institute_emails" ON public.institute_emails FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_phones Admins can update institute_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update institute_phones" ON public.institute_phones FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_photos Admins can update institute_photos; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update institute_photos" ON public.institute_photos FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_types Admins can update institute_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update institute_types" ON public.institute_types FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institute_updates Admins can update institute_updates; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update institute_updates" ON public.institute_updates FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: institutes Admins can update institutes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update institutes" ON public.institutes FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_categories Admins can update job_categories; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update job_categories" ON public.job_categories FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_media Admins can update job_media; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update job_media" ON public.job_media FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_roadmap_sections Admins can update job_roadmap_sections; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update job_roadmap_sections" ON public.job_roadmap_sections FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: job_sub_roles Admins can update job_sub_roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update job_sub_roles" ON public.job_sub_roles FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: jobs Admins can update jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update jobs" ON public.jobs FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: news_ticker Admins can update news_ticker; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update news_ticker" ON public.news_ticker FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: popular_skills Admins can update popular_skills; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update popular_skills" ON public.popular_skills FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: reported_issues Admins can update reported_issues; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update reported_issues" ON public.reported_issues FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_courses Admins can update rpl_center_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_center_courses" ON public.rpl_center_courses FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_emails Admins can update rpl_center_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_center_emails" ON public.rpl_center_emails FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_phones Admins can update rpl_center_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_center_phones" ON public.rpl_center_phones FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_source_links Admins can update rpl_center_source_links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_center_source_links" ON public.rpl_center_source_links FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_trades Admins can update rpl_center_trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_center_trades" ON public.rpl_center_trades FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_centers Admins can update rpl_centers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_centers" ON public.rpl_centers FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_cities Admins can update rpl_cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_cities" ON public.rpl_cities FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_districts Admins can update rpl_districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_districts" ON public.rpl_districts FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_institution_types Admins can update rpl_institution_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_institution_types" ON public.rpl_institution_types FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_sector_courses Admins can update rpl_sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_sector_courses" ON public.rpl_sector_courses FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_sectors Admins can update rpl_sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_sectors" ON public.rpl_sectors FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_trades Admins can update rpl_trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_trades" ON public.rpl_trades FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_types Admins can update rpl_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update rpl_types" ON public.rpl_types FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: sector_courses Admins can update sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update sector_courses" ON public.sector_courses FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: sectors Admins can update sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update sectors" ON public.sectors FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: skill_hubs Admins can update skill_hubs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update skill_hubs" ON public.skill_hubs FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: user_roles Admins can view all roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: reported_issues Admins can view reported_issues; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can view reported_issues" ON public.reported_issues FOR SELECT USING (public.has_role(auth.uid(), 'admin'::public.app_role));


--
-- Name: rpl_center_images Allow public read access on rpl_center_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Allow public read access on rpl_center_images" ON public.rpl_center_images FOR SELECT USING (true);


--
-- Name: reported_issues Anyone can insert reported_issues; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can insert reported_issues" ON public.reported_issues FOR INSERT WITH CHECK (true);


--
-- Name: free_course_source_links Anyone can view free course source links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view free course source links" ON public.free_course_source_links FOR SELECT USING (true);


--
-- Name: rpl_center_source_links Anyone can view rpl center source links; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Anyone can view rpl center source links" ON public.rpl_center_source_links FOR SELECT USING (true);


--
-- Name: beginner_cards Public read beginner_cards; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read beginner_cards" ON public.beginner_cards FOR SELECT USING (true);


--
-- Name: cities Public read cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read cities" ON public.cities FOR SELECT USING (true);


--
-- Name: course_types Public read course_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read course_types" ON public.course_types FOR SELECT USING (true);


--
-- Name: districts Public read districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read districts" ON public.districts FOR SELECT USING (true);


--
-- Name: divisions Public read divisions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read divisions" ON public.divisions FOR SELECT USING (true);


--
-- Name: free_course_institute_types Public read fc_institute_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read fc_institute_types" ON public.free_course_institute_types FOR SELECT USING (true);


--
-- Name: featured_slides Public read featured_slides; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read featured_slides" ON public.featured_slides FOR SELECT USING (true);


--
-- Name: free_course_cities Public read free_course_cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_cities" ON public.free_course_cities FOR SELECT USING (true);


--
-- Name: free_course_details Public read free_course_details; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_details" ON public.free_course_details FOR SELECT USING (true);


--
-- Name: free_course_districts Public read free_course_districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_districts" ON public.free_course_districts FOR SELECT USING (true);


--
-- Name: free_course_emails Public read free_course_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_emails" ON public.free_course_emails FOR SELECT USING (true);


--
-- Name: free_course_images Public read free_course_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_images" ON public.free_course_images FOR SELECT USING (true);


--
-- Name: free_course_items Public read free_course_items; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_items" ON public.free_course_items FOR SELECT USING (true);


--
-- Name: free_course_phones Public read free_course_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_phones" ON public.free_course_phones FOR SELECT USING (true);


--
-- Name: free_course_sector_courses Public read free_course_sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_sector_courses" ON public.free_course_sector_courses FOR SELECT USING (true);


--
-- Name: free_course_sectors Public read free_course_sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_sectors" ON public.free_course_sectors FOR SELECT USING (true);


--
-- Name: free_course_websites Public read free_course_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_course_websites" ON public.free_course_websites FOR SELECT USING (true);


--
-- Name: free_courses Public read free_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read free_courses" ON public.free_courses FOR SELECT USING (true);


--
-- Name: institute_batches Public read institute_batches; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institute_batches" ON public.institute_batches FOR SELECT USING (true);


--
-- Name: institute_courses Public read institute_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institute_courses" ON public.institute_courses FOR SELECT USING (true);


--
-- Name: institute_cover_images Public read institute_cover_images; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institute_cover_images" ON public.institute_cover_images FOR SELECT USING (true);


--
-- Name: institute_emails Public read institute_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institute_emails" ON public.institute_emails FOR SELECT USING (true);


--
-- Name: institute_phones Public read institute_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institute_phones" ON public.institute_phones FOR SELECT USING (true);


--
-- Name: institute_photos Public read institute_photos; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institute_photos" ON public.institute_photos FOR SELECT USING (true);


--
-- Name: institute_types Public read institute_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institute_types" ON public.institute_types FOR SELECT USING (true);


--
-- Name: institute_updates Public read institute_updates; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institute_updates" ON public.institute_updates FOR SELECT USING (true);


--
-- Name: institute_websites Public read institute_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institute_websites" ON public.institute_websites FOR SELECT USING (true);


--
-- Name: institutes Public read institutes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read institutes" ON public.institutes FOR SELECT USING (true);


--
-- Name: job_categories Public read job_categories; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read job_categories" ON public.job_categories FOR SELECT USING (true);


--
-- Name: job_media Public read job_media; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read job_media" ON public.job_media FOR SELECT USING (true);


--
-- Name: job_roadmap_sections Public read job_roadmap_sections; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read job_roadmap_sections" ON public.job_roadmap_sections FOR SELECT USING (true);


--
-- Name: job_sub_roles Public read job_sub_roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read job_sub_roles" ON public.job_sub_roles FOR SELECT USING (true);


--
-- Name: jobs Public read jobs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read jobs" ON public.jobs FOR SELECT USING (true);


--
-- Name: news_ticker Public read news_ticker; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read news_ticker" ON public.news_ticker FOR SELECT USING (true);


--
-- Name: popular_skills Public read popular_skills; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read popular_skills" ON public.popular_skills FOR SELECT USING (true);


--
-- Name: rpl_center_courses Public read rpl_center_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_center_courses" ON public.rpl_center_courses FOR SELECT USING (true);


--
-- Name: rpl_center_emails Public read rpl_center_emails; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_center_emails" ON public.rpl_center_emails FOR SELECT USING (true);


--
-- Name: rpl_center_phones Public read rpl_center_phones; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_center_phones" ON public.rpl_center_phones FOR SELECT USING (true);


--
-- Name: rpl_center_trades Public read rpl_center_trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_center_trades" ON public.rpl_center_trades FOR SELECT USING (true);


--
-- Name: rpl_center_websites Public read rpl_center_websites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_center_websites" ON public.rpl_center_websites FOR SELECT USING (true);


--
-- Name: rpl_centers Public read rpl_centers; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_centers" ON public.rpl_centers FOR SELECT USING (true);


--
-- Name: rpl_cities Public read rpl_cities; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_cities" ON public.rpl_cities FOR SELECT USING (true);


--
-- Name: rpl_districts Public read rpl_districts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_districts" ON public.rpl_districts FOR SELECT USING (true);


--
-- Name: rpl_institution_types Public read rpl_institution_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_institution_types" ON public.rpl_institution_types FOR SELECT USING (true);


--
-- Name: rpl_sector_courses Public read rpl_sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_sector_courses" ON public.rpl_sector_courses FOR SELECT USING (true);


--
-- Name: rpl_sectors Public read rpl_sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_sectors" ON public.rpl_sectors FOR SELECT USING (true);


--
-- Name: rpl_trades Public read rpl_trades; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_trades" ON public.rpl_trades FOR SELECT USING (true);


--
-- Name: rpl_types Public read rpl_types; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read rpl_types" ON public.rpl_types FOR SELECT USING (true);


--
-- Name: sector_courses Public read sector_courses; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read sector_courses" ON public.sector_courses FOR SELECT USING (true);


--
-- Name: sectors Public read sectors; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read sectors" ON public.sectors FOR SELECT USING (true);


--
-- Name: skill_hubs Public read skill_hubs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Public read skill_hubs" ON public.skill_hubs FOR SELECT USING (true);


--
-- Name: profiles Users can update their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING ((auth.uid() = id));


--
-- Name: profiles Users can view their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING ((auth.uid() = id));


--
-- Name: user_roles Users can view their own roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own roles" ON public.user_roles FOR SELECT TO authenticated USING ((auth.uid() = user_id));


--
-- Name: beginner_cards; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.beginner_cards ENABLE ROW LEVEL SECURITY;

--
-- Name: cities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;

--
-- Name: course_types; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.course_types ENABLE ROW LEVEL SECURITY;

--
-- Name: districts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;

--
-- Name: divisions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.divisions ENABLE ROW LEVEL SECURITY;

--
-- Name: featured_slides; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.featured_slides ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_cities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_cities ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_details; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_details ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_districts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_districts ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_emails; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_emails ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_images; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_images ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_institute_types; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_institute_types ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_items; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_items ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_phones; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_phones ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_sector_courses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_sector_courses ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_sectors; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_sectors ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_source_links; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_source_links ENABLE ROW LEVEL SECURITY;

--
-- Name: free_course_websites; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_course_websites ENABLE ROW LEVEL SECURITY;

--
-- Name: free_courses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.free_courses ENABLE ROW LEVEL SECURITY;

--
-- Name: institute_batches; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institute_batches ENABLE ROW LEVEL SECURITY;

--
-- Name: institute_courses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institute_courses ENABLE ROW LEVEL SECURITY;

--
-- Name: institute_cover_images; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institute_cover_images ENABLE ROW LEVEL SECURITY;

--
-- Name: institute_emails; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institute_emails ENABLE ROW LEVEL SECURITY;

--
-- Name: institute_phones; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institute_phones ENABLE ROW LEVEL SECURITY;

--
-- Name: institute_photos; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institute_photos ENABLE ROW LEVEL SECURITY;

--
-- Name: institute_types; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institute_types ENABLE ROW LEVEL SECURITY;

--
-- Name: institute_updates; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institute_updates ENABLE ROW LEVEL SECURITY;

--
-- Name: institute_websites; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institute_websites ENABLE ROW LEVEL SECURITY;

--
-- Name: institutes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.institutes ENABLE ROW LEVEL SECURITY;

--
-- Name: job_categories; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.job_categories ENABLE ROW LEVEL SECURITY;

--
-- Name: job_media; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.job_media ENABLE ROW LEVEL SECURITY;

--
-- Name: job_roadmap_sections; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.job_roadmap_sections ENABLE ROW LEVEL SECURITY;

--
-- Name: job_sub_roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.job_sub_roles ENABLE ROW LEVEL SECURITY;

--
-- Name: jobs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

--
-- Name: news_ticker; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.news_ticker ENABLE ROW LEVEL SECURITY;

--
-- Name: popular_skills; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.popular_skills ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: reported_issues; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.reported_issues ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_center_courses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_center_courses ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_center_emails; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_center_emails ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_center_images; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_center_images ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_center_phones; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_center_phones ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_center_source_links; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_center_source_links ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_center_trades; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_center_trades ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_center_websites; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_center_websites ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_centers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_centers ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_cities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_cities ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_districts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_districts ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_institution_types; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_institution_types ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_sector_courses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_sector_courses ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_sectors; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_sectors ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_trades; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_trades ENABLE ROW LEVEL SECURITY;

--
-- Name: rpl_types; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rpl_types ENABLE ROW LEVEL SECURITY;

--
-- Name: sector_courses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.sector_courses ENABLE ROW LEVEL SECURITY;

--
-- Name: sectors; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.sectors ENABLE ROW LEVEL SECURITY;

--
-- Name: skill_hubs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.skill_hubs ENABLE ROW LEVEL SECURITY;

--
-- Name: user_roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--




COMMIT;