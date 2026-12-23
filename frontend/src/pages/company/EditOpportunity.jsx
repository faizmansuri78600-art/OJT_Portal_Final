import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Briefcase } from "lucide-react";
import { DataState, PageHeader, StatusBadge, useToast } from "../../components/common";
import OpportunityForm, { opportunityToValues } from "../../components/company/OpportunityForm.jsx";
import { fieldErrorsFromApi } from "../../components/company/companyHelpers.js";
import useFetch from "../../hooks/useFetch.js";
import { PATHS } from "../../routes/paths.js";
import { getErrorCode, getErrorMessage } from "../../services/api.js";
import * as companyService from "../../services/companyService.js";
import * as studentService from "../../services/studentService.js";

// OWNER: Hafsa | Route: /company/opportunities/:id/edit
// Load: GET /opportunities/:id (studentService.getOpportunity: companies may read their OWN opportunity, 404 for others)
//       -> { id, title, description, skills[], mode, location, duration, isPaid, status, lastDate, seats, seatsFilled, ... }
// Save: PUT /opportunities/:id with ONLY the changed fields. Status is never edited here (use Publish / Close).
// API 400 SEATS_BELOW_FILLED is shown under the Seats field.
const LABELS = { title: "Title", description: "Description", skillsRequired: "Skills", mode: "Mode", location: "Location", duration: "Duration", isPaid: "Paid", seats: "Seats", lastDate: "Last date" };

export default function EditOpportunity() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => studentService.getOpportunity(id), [id]);
  const [saving, setSaving] = useState(null);
  const [serverErrors, setServerErrors] = useState({});
  const back = () => navigate(`${PATHS.COMPANY.MANAGE_OPPORTUNITIES}${data?.status ? `?tab=${data.status}` : ""}`);

  const submit = async (body) => {
    if (Object.keys(body).length === 0) return toast.info("No changes to save.");
    setSaving("save");
    setServerErrors({});
    try {
      await companyService.updateOpportunity(id, body);
      toast.success("Opportunity updated");
      back();
    } catch (err) {
      const fields = fieldErrorsFromApi(err, LABELS);
      if (getErrorCode(err) === "SEATS_BELOW_FILLED") fields.seats = getErrorMessage(err);
      setServerErrors(fields);
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div>
      <PageHeader title="Edit Opportunity" subtitle={data?.title} actions={data?.status ? <StatusBadge status={data.status} /> : null} />
      <DataState loading={loading} error={error} onRetry={reload} empty={!data} emptyIcon={Briefcase} emptyTitle="Opportunity not found" emptyText="It may have been removed, or it belongs to another company.">
        {data && (
          <OpportunityForm key={id} mode="edit" initial={opportunityToValues(data)} seatsFilled={data.seatsFilled ?? 0}
            saving={saving} serverErrors={serverErrors} onSubmit={submit} onCancel={back} />
        )}
      </DataState>
    </div>
  );
}
