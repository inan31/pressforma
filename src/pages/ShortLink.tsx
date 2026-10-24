import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export default function ShortLink() {
  const { code = "" } = useParams();
  const [error, setError] = useState("");
  useEffect(() => {
    supabase.functions.invoke("short-link", { body: { code } }).then(({ data, error }) => {
      if (data?.link) window.location.replace(data.link);
      else setError(data?.error || (error ? "লিংকটির মেয়াদ শেষ বা আগে ব্যবহার হয়েছে। নতুন লিংক চেয়ে নিন।" : "ভুল লিংক"));
    });
  }, [code]);
  return <div className="flex min-h-screen items-center justify-center p-6 text-center"><p className={error ? "text-destructive font-semibold" : "text-muted-foreground"}>{error || "পাসওয়ার্ড বদলের পাতায় নেওয়া হচ্ছে…"}</p></div>;
}
