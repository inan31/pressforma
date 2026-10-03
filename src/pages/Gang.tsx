// The old Gang page is gone — everything now lives on /job with the
// three-way classification (একক জব / এক শিটে অনেক কাজ / অটো গ্যাং).
// /gang opens the auto gang part of /job.
import { Navigate } from "react-router-dom";

export default function Gang() {
  return <Navigate to="/job?mode=auto" replace />;
}
