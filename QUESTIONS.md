# QUESTIONS.md - Clarification Questions

These are questions I would have asked the product manager before beginning, along with the assumptions I made in their absence.

---

## 1. Job Reassignment Policy
**Question**: If a technician has started a job (`in_progress`), can the admin reassign it to another technician? Should the original technician be notified?

**Assumption made**: Admin can reassign at any status except `completed` and `cancelled`. Both the old and new technician receive notifications. This mirrors real-world dispatch scenarios where handoffs happen.

---

## 2. Client Self-Registration
**Question**: Can clients register themselves, or are they added by the admin?

**Assumption made**: Admin-only registration for all roles. The brief says "internal platform" — open registration would expose the system to unauthorized access. Invite-based flows (magic links) were considered but out of scope for this submission.

---

## 3. Notification Delivery
**Question**: What does "informed" mean — email, in-app, SMS, webhook?

**Assumption made**: In-app notifications only. The brief says no paid services. Email requires an SMTP provider. The implementation is abstracted so email can be dropped in later.

---

## 4. Job Cancellation Rules
**Question**: Who can cancel a job? Can a client cancel their own job? Can they cancel once a technician is in-progress?

**Assumption made**: Only admins can cancel jobs. Clients cannot cancel because the technician may already be en route. This avoids edge cases around partial work and billing.

---

## 5. Technician Unavailability
**Question**: What happens if a technician marks themselves unavailable while a job is assigned to them? Should their jobs be automatically redistributed?

**Assumption made**: No automatic redistribution. The `availability` flag only affects the "suggest technician" UI during assignment. Admins must manually reassign. Automated redistribution would require business rules (skill matching, geography) that weren't defined.

---

## 6. Job Deletion vs. Archiving
**Question**: Should jobs ever be permanently deleted? Is there a retention policy?

**Assumption made**: Soft delete only (`isDeleted: true`). Jobs are never destroyed. The activity log and job history are treated as an audit record. Only admins can soft-delete; only admins can restore.

---

## 7. Multi-Technician Jobs
**Question**: Can a single job be assigned to more than one technician (e.g., a large installation requiring a team)?

**Assumption made**: One technician per job. The schema uses a single `technician` reference. Multi-technician support would require a significant schema change (array of refs, per-technician status) and wasn't clearly implied by the brief.

---

## 8. Client Visibility into Technician Details
**Question**: What technician information should clients see? Full contact details, or just name and status?

**Assumption made**: Clients see the technician's name, email, and phone number when viewing a job. This allows them to coordinate directly if needed, without exposing internal system data (skill lists, availability flags).

