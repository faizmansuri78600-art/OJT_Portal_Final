# 01 DATABASE (MongoDB Atlas, 20 collections, string `_id`)

General: `_id` is a STRING like U001, S1001. Models use `_id: { type: String }` and an explicit collection name. New ids ONLY from `nextId("<collection>", session)` (counters collection).
Date-only fields are "YYYY-MM-DD" strings in IST. Timestamps (createdAt, sentOn, companySubmittedOn, finalizedOn, approvedOn, at) are real Date values.
Foreign keys are plain string fields; MongoDB does not enforce them, so services and transactions must.

### users
`_id` U001 | email (unique, lowercase), passwordHash (bcrypt), role, status, emailVerified, mustChangePassword, createdAt, verifyTokenHash, verifyTokenExpiresAt, resetTokenHash, resetTokenExpiresAt.

### administrators
`_id` A001 | userId (unique), name.

### collegecoordinators
`_id` CG01 | userId (unique), name, department.

### faculties
`_id` F001 | userId (unique), name, department, designation.

### companies
`_id` C001 | verifiedByCoordinatorId (-> collegecoordinators), companyName, street, city, state, zipCode, website, description, isVerified, approvalStatus, rejectReason, approvedOn, logoUrl, proofUrl. isVerified is true ONLY when approvalStatus = Approved (keep in sync).

### companycoordinators
`_id` CC01 | userId (unique), companyId (-> companies), name, designation. Several coordinators may belong to one company; the one who confirms joining is the supervisor.

### students
`_id` S1001 | userId (unique), verifiedByCoordinatorId, rollNumber (unique), name, department, cgpa (number 0-10, whole numbers like 8 are valid), profilePhotoUrl, resumeUrl, isVerified, verificationStatus, rejectReason, phone, year, skills[]. isVerified true ONLY when verificationStatus = Verified.

### ojtopportunities
`_id` O0001 | companyId, createdByCoordinatorId (-> companycoordinators), title, description, skillsRequired (string), duration, mode (onsite|remote|hybrid), location, isPaid, status, postedOn, seats, seatsFilled, lastDate. seatsFilled = number of Offer Accepted applications.

### applications
`_id` AP001 | studentId, opportunityId, status, appliedOn, reviewedOn, coverNote, offerExpiresOn, rejectReason. Unique (studentId, opportunityId).

### assignedojts
`_id` AJ001 | applicationId (unique), studentId, companyId, facultyId, assignedByCoordinatorId (-> collegecoordinators), supervisorId (-> companycoordinators, same company), startDate, endDate, requiredHours (copied from settings, default 120), status, mentorHistory[{facultyId, from, to, reason}], terminateReason.
Created ONLY when the College Coordinator assigns a mentor (status Assigned). Unique partial index on studentId where status in (Assigned, Ongoing): one active placement per student.

### attendances
no custom `_id` (ObjectId) | assignedOjtId, date, status (Present|Half Day|Absent), hoursLogged (0-8), approvalStatus, approvedByCoordinatorId (-> companycoordinators), rejectReason, taskNote, addedByCompany. Unique (assignedOjtId, date).

### weeklyreports
`_id` WR001 | assignedOjtId, weekNumber, taskAssigned, workCompleted, learnings, challenges, attachmentUrl, status, isLate, submittedOn, facultyRemarks. Unique (assignedOjtId, weekNumber).

### finalreports
`_id` FR001 | assignedOjtId (unique), fileUrl, submittedOn, status, facultyRemarks.

### evaluations
`_id` E001 | assignedOjtId (unique), evaluatedByFacultyId, evaluatedByCoordinatorId (-> companycoordinators), hoursMarks, performanceMarks, punctualityMarks, weeklyReportMarks, finalReportMarks, vivaMarks, totalMarks (null until Finalized), evaluatedOn, companyStatus, collegeStatus, companySubmittedOn, collegeSubmittedOn, resultStatus, finalizedByCoordinatorId, finalizedOn. One document per placement filled by two parties.

### certificates
`_id` CERT-0001 | assignedOjtId (unique), issuedByCoordinatorId (-> companycoordinators), issueDate, certificateUrl, status, revokedReason, verifyCode (unique).

### announcements
`_id` AN001 | publishedByCoordinatorId, title, message, publishedOn, audience (All|Students|Companies|Mentors), expiresOn.

### notifications
`_id` N0001 | userId, message, isRead, sentOn, type, link. Created by the server through `notify()`.

### counters
`_id` = collection name | prefix, pad, seq. Example: { _id: "students", prefix: "S", pad: 4, seq: 1015 } -> next S1016.

### settings
one document `_id: "global"` | requiredHours 120, dailyMaxHours 8, mentorLimit 10, passMark 40, offerValidityDays 7, academicYear, updatedAt. Changes affect only NEW placements.

### auditlogs
`_id` AL0001 | actorUserId, action, entity, entityId, before, after, reason, at. Append only.
