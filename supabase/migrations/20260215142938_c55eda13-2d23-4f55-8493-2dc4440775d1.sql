
-- Drop legacy database functions first
DROP FUNCTION IF EXISTS public.reorder_free_courses_after_delete() CASCADE;
DROP FUNCTION IF EXISTS public.reorder_institutes_after_delete() CASCADE;
DROP FUNCTION IF EXISTS public.reorder_rpl_centers_after_delete() CASCADE;
DROP FUNCTION IF EXISTS public.set_free_course_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.set_institute_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.set_job_category_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.set_job_sort_order() CASCADE;
DROP FUNCTION IF EXISTS public.check_free_course_submission_rate_limit(text) CASCADE;
DROP FUNCTION IF EXISTS public.check_report_rate_limit(text) CASCADE;
DROP FUNCTION IF EXISTS public.check_rpl_submission_rate_limit(text) CASCADE;
DROP FUNCTION IF EXISTS public.check_submission_rate_limit(text) CASCADE;

-- RPL Centers (drop child tables first)
DROP TABLE IF EXISTS public.rpl_center_courses CASCADE;
DROP TABLE IF EXISTS public.rpl_center_emails CASCADE;
DROP TABLE IF EXISTS public.rpl_center_images CASCADE;
DROP TABLE IF EXISTS public.rpl_center_phones CASCADE;
DROP TABLE IF EXISTS public.rpl_center_source_links CASCADE;
DROP TABLE IF EXISTS public.rpl_center_trades CASCADE;
DROP TABLE IF EXISTS public.rpl_center_websites CASCADE;
DROP TABLE IF EXISTS public.rpl_submissions CASCADE;
DROP TABLE IF EXISTS public.rpl_centers CASCADE;
DROP TABLE IF EXISTS public.rpl_cities CASCADE;
DROP TABLE IF EXISTS public.rpl_districts CASCADE;
DROP TABLE IF EXISTS public.rpl_institution_types CASCADE;
DROP TABLE IF EXISTS public.rpl_sector_courses CASCADE;
DROP TABLE IF EXISTS public.rpl_sectors CASCADE;
DROP TABLE IF EXISTS public.rpl_trades CASCADE;
DROP TABLE IF EXISTS public.rpl_types CASCADE;

-- Institutes (drop child tables first)
DROP TABLE IF EXISTS public.institute_batches CASCADE;
DROP TABLE IF EXISTS public.institute_courses CASCADE;
DROP TABLE IF EXISTS public.institute_cover_images CASCADE;
DROP TABLE IF EXISTS public.institute_emails CASCADE;
DROP TABLE IF EXISTS public.institute_phones CASCADE;
DROP TABLE IF EXISTS public.institute_photos CASCADE;
DROP TABLE IF EXISTS public.institute_submissions CASCADE;
DROP TABLE IF EXISTS public.institute_updates CASCADE;
DROP TABLE IF EXISTS public.institute_websites CASCADE;
DROP TABLE IF EXISTS public.institutes CASCADE;
DROP TABLE IF EXISTS public.institute_types CASCADE;
DROP TABLE IF EXISTS public.course_types CASCADE;

-- Free Courses (drop child tables first)
DROP TABLE IF EXISTS public.free_course_cities CASCADE;
DROP TABLE IF EXISTS public.free_course_details CASCADE;
DROP TABLE IF EXISTS public.free_course_emails CASCADE;
DROP TABLE IF EXISTS public.free_course_images CASCADE;
DROP TABLE IF EXISTS public.free_course_items CASCADE;
DROP TABLE IF EXISTS public.free_course_phones CASCADE;
DROP TABLE IF EXISTS public.free_course_sector_courses CASCADE;
DROP TABLE IF EXISTS public.free_course_source_links CASCADE;
DROP TABLE IF EXISTS public.free_course_submissions CASCADE;
DROP TABLE IF EXISTS public.free_course_websites CASCADE;
DROP TABLE IF EXISTS public.free_courses CASCADE;
DROP TABLE IF EXISTS public.free_course_districts CASCADE;
DROP TABLE IF EXISTS public.free_course_institute_types CASCADE;
DROP TABLE IF EXISTS public.free_course_sectors CASCADE;

-- Jobs (drop child tables first)
DROP TABLE IF EXISTS public.job_media CASCADE;
DROP TABLE IF EXISTS public.job_roadmap_sections CASCADE;
DROP TABLE IF EXISTS public.job_sub_roles CASCADE;
DROP TABLE IF EXISTS public.jobs CASCADE;
DROP TABLE IF EXISTS public.job_categories CASCADE;

-- BekarJobs Core
DROP TABLE IF EXISTS public.beginner_cards CASCADE;
DROP TABLE IF EXISTS public.cities CASCADE;
DROP TABLE IF EXISTS public.districts CASCADE;
DROP TABLE IF EXISTS public.divisions CASCADE;
DROP TABLE IF EXISTS public.sectors CASCADE;
DROP TABLE IF EXISTS public.sector_courses CASCADE;
DROP TABLE IF EXISTS public.popular_skills CASCADE;
DROP TABLE IF EXISTS public.skill_hubs CASCADE;
DROP TABLE IF EXISTS public.static_routes CASCADE;
DROP TABLE IF EXISTS public.reported_issues CASCADE;
