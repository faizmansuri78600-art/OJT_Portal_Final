import { useEffect, useState } from "react";
import * as publicService from "../services/publicService.js";

// Site settings for the public navbar / footer (GET /public/site). If the call fails the shell still shows
// the brand and the Login link (scenario S65): it never invents contact details.
export default function usePublicSite() {
  const [site, setSite] = useState(null);
  useEffect(() => {
    let alive = true;
    publicService.getSite().then((d) => alive && setSite(d)).catch(() => alive && setSite(null));
    return () => { alive = false; };
  }, []);
  return site;
}
