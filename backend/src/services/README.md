# services/

ALL business rules (R1 to R20 in AI_CONTEXT/02_RULES.md) live here, not in controllers.
Controllers stay thin: read request -> call a service -> send response.

One file per area, for example:
- auth.service.js            (Junaid)
- student.service.js         (Safwan)
- attendance.service.js      (Sameer)
- company.service.js         (Hafsa)
- coordinator.service.js     (Noziya)
- mentor.service.js          (Ayesha)
- admin.service.js           (Faizan)

Multi-document changes (register, accept offer, assign mentor, finalise) use a transaction:
  const session = await mongoose.startSession();
  await session.withTransaction(async () => { ... pass { session } to every call ... });
  session.endSession();
