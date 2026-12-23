import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader, useToast } from "../../components/common";
import OpportunityForm from "../../components/company/OpportunityForm.jsx";
import { fieldErrorsFromApi } from "../../components/company/companyHelpers.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";

// OWNER: Hafsa | Route: /company/opportunities/new
// POST /opportunities with status "Draft" (Save as Draft) or "Open" (Publish). The shared OpportunityForm builds the body.
// A company that is not Approved gets 403 from the API: the message is shown in a toast.
const LABELS = { title: "Title", description: "Description", skillsRequired: "Skills", mode: "Mode", location: "Location", duration: "Duration", isPaid: "Paid", seats: "Seats", lastDate: "Last date" };

export default function PostOpportunity() {
  const navigate = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(null);
  const [serverErrors, setServerErrors] = useState({});

  const submit = async (body, intent) => {
    setSaving(intent);
    setServerErrors({});
    try {
      await companyService.createOpportunity({ ...body, status: intent === "publish" ? "Open" : "Draft" });
      toast.success(intent === "publish" ? "Opportunity published" : "Draft saved");
      navigate(`${PATHS.COMPANY.MANAGE_OPPORTUNITIES}?tab=${intent === "publish" ? "Open" : "Draft"}`);
    } catch (err) {
      setServerErrors(fieldErrorsFromApi(err, LABELS));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div>
      <PageHeader title="Post Opportunity" subtitle="Describe the OJT role. Save it as a draft or publish it for students right away." />
      <OpportunityForm mode="create" saving={saving} serverErrors={serverErrors} onSubmit={submit} onCancel={() => navigate(PATHS.COMPANY.MANAGE_OPPORTUNITIES)} />
    </div>
  );
}
