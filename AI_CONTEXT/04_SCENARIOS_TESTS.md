# 04 SCENARIOS AND TESTS

## Scenarios (expected behaviour)
S01 duplicate email -> 409. S02 register with role Admin/Faculty/Coordinator -> 400. S03 login before email verified -> blocked + resend option.
S04 many wrong passwords -> rate limit, generic message. S05 forgot password unknown email -> same generic message. S06 expired/used reset link -> rejected.
S07 company Pending logs in -> only pending page; opportunity APIs 403. S08 company Rejected -> reason shown, edit + resubmit -> Pending. S09 company Suspended -> new posts blocked, open posts hidden, running OJTs continue.
S10 unverified student applies -> blocked. S11 student without resume applies -> blocked. S12 apply twice -> blocked (unique index). S13 apply after lastDate or seats full -> blocked, opportunity Closed.
S14 withdraw after Selected -> not allowed (use decline). S15 student selected by 2 companies -> accepts one, other Withdrawn/Offer Declined, seats freed. S16 offer older than 7 days -> auto Offer Declined.
S17 reduce seats below seatsFilled -> rejected. S18 delete opportunity with applications -> blocked (close only). S19 close with pending applicants -> no new applications, existing can be processed. S20 select when seats full -> blocked.
S21 mentor at limit -> assignment blocked. S22 reassign mentor -> history kept, new mentor sees student. S23 confirm joining without mentor (no placement) or supervisor from another company -> blocked.
S24 attendance before Ongoing -> blocked. S25 attendance twice same date -> blocked (edit while Pending). S26 future date -> blocked. S27 exceeds remaining hours -> blocked/capped.
S28 company rejects attendance -> reason required, student corrects and resubmits. S29 diary late -> isLate flag. S30 mentor requests changes -> remark mandatory, student edits and resubmits.
S31 final report before required hours -> blocked. S32 student leaves -> Coordinator terminates (reason), hours kept, no certificate. S33 company requests termination -> Coordinator decides.
S34 marks above limit/negative/non-numeric -> rejected by form and server. S35 edit evaluation after Finalized -> blocked, Admin unlock with reason + audit log. S36 hours not reached at end date -> cannot be Ready, Coordinator extends endDate.
S37 total below pass mark -> Completed with result, Issue Certificate blocked. S38 another student's certificate/resume id in URL -> 403. S39 token expired -> 401, auto logout, return after login.
S40 wrong role opens admin URL or API -> redirect/403. S41 Admin suspends logged-in user -> next call fails. S42 last admin or self suspend/delete -> blocked.
S43 bad file type or oversize -> rejected. S44 two coordinators approve same company -> second 'already processed'. S45 refresh on deep link -> works, still logged in.
S46 backend down -> friendly error + Retry. S47 responsive layouts 360/768/1366. S48 duplicate roll number at register -> blocked.
S49 issue certificate before Finalized or for Terminated placement -> blocked.

## Test recipe for EVERY endpoint (Postman or Jest + Supertest)
1. No token -> 401 (except public routes).
2. Token of a wrong role -> 403.
3. Token of the right role but someone else's record (change the id) -> 403 or 404, no foreign data.
4. Invalid body (missing field, unknown field, wrong type, out-of-range number) -> 400 with a clear message.
5. Valid request -> 200/201 and the database changed exactly as expected (check in Atlas).
6. Each rule/scenario of the endpoint (see the module file) has at least one test.
7. Response shape is `{ success, data, message, code }`; no password hash, token hash or internal error text in any response.

## Test logins (database `aisc_ojt_portal_v2_test`, password for all: Test@1234, test DB only)
ahmed.hod@aisc.edu (Administrator, U001) | sheikh.admin@aisc.edu (second admin) | khan.coordinator@aisc.edu (CollegeCoordinator CG01) | patil.coordinator@aisc.edu (CG02) |
sharma.faculty@aisc.edu (F001: AJ001 + AJ003) | farida.faculty@aisc.edu (F002: AJ002 + AJ004, E004 Ready) | rahman.faculty@aisc.edu (F003: AJ005 + AJ006) | meera.faculty@aisc.edu (must change password) |
rao@infotech.com (CC01, C001) | sunita@infotech.com (CC09, C001) | anjali@datasense.ai (CC04, C004: issues AJ004 certificate) | kavita@greenleafsoft.com (C006 Pending) | salman@quickbridgeit.com (C007 Rejected) | trisha@appnest.co (C008 Suspended) |
ayesha.khan@aisc.edu (S1001, AJ001 Assigned) | sana.iqbal@aisc.edu (S1003, AJ003 Ongoing) | imran.baig@aisc.edu (S1004, AJ004 120/120 hours) | kabir.joshi@aisc.edu (S1011, two Selected offers) |
meera.nair@aisc.edu (S1012 no resume) | sameer.pathan@aisc.edu (S1013 Pending) | hina.qureshi@aisc.edu (S1014 Rejected) | omar.farooqui@aisc.edu (S1015 PendingEmail) | aman.shaikh@aisc.edu (S1007 Completed, CERT-0001) | fatima.sheikh@aisc.edu (S1010 Terminated).

## Scenario -> data
S10/S11: S1013, S1012. S12: Kabir applies again to O0010. S13: O0011 (full), O0014 (expired). S15: Kabir AP013 + AP014. S16: set AP013.offerExpiresOn to a past date, run job.
S21: set settings.mentorLimit = 2. S28: AJ003 Rejected rows. S31: AJ003 (68 approved hours). R10/R11: AJ004 (120/120). Finalize test: E004 (Ready) on AJ004 -> total 80, CC04 issues certificate.
S35: E001 Finalized. S37: E003 total 38. S38: Ayesha's token on CERT-0001. S42: U001 + U002.
