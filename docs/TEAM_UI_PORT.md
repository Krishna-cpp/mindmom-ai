# Team UI port

The team checkout is the visual reference. The route owners below remain responsible for authentication, consent, data and safety.

| Team route or component | Real app owner |
| --- | --- |
| /, LandingWorld, World, ParticleSculpture, Glow, Boundary, ScrollCraftMount | / and components/landing, with lazy scene modules |
| CompanionDemo | Landing companion preview, labelled demo |
| /login | /signin and components/auth/signin |
| /mother and MotherAtmosphere | /mom and its layout |
| /mother/companion, CompanionOrb, Orb, Waveform | /mom/companion and components/mom/companion |
| /mother/checkin, /mother/mood, /mother/insights | /mom/checkin, /mom/mood, /mom/insights |
| /mother/screening | /mom/epds using content/epds.ts |
| /mother/garden, Plant, /mother/wellness, Breathing | /mom/garden, /mom/wellness and the local wellness helpers |
| /mother/journal, /mother/support, /mother/settings | /mom/journal, /mom/support, /mom/privacy |
| /doctor, /doctor/alerts, /doctor/patients, /doctor/appointments | /clinic, /clinic, /clinic/mothers, /clinic/appointments |
| /asha, /asha/tasks, /asha/mothers, /asha/offline | /asha and its task, roster and outbox views |
| /family, /family/requests, /family/connection, /family/guidance | /family, with linkage controlled by /mom/privacy |
| /admin, /admin/users, /admin/audit | /admin aggregate view and /admin/audit |
| Dock, Glass, Toggle, A11y | components/team/dock, shared surface styles and existing accessible controls |
| Real app additions | /demo replay, /crisis and additional mother and clinic routes |

| Team mock action | Real service or local owner |
| --- | --- |
| auth login, logout and role selection | auth.demoLogin, auth.logout, auth.getSession |
| reset | /api/demo (reset action) |
| addCheckIn, addMood | checkins.submitCheckIn and mother.getMother |
| addScreening | screening.submitEpds, immediate item 10 routing and credited EPDS content |
| saveJournal, deleteJournal | journal.list, journal.save, journal.remove on the device |
| setSettings | i18n locale and local display preferences, consent.updateConsent for uploads |
| addAppointment, updateAppointment | support.scheduleAppointment, support.updateAppointment and support.listAppointments |
| addNote, updateAlert | alerts.act, alerts.listAlerts and alerts.subscribeLive |
| raiseDemoAlert | persisted scoring and escalation via the check-in, screening, chat and urgent-help flows |
| assignFollowUp, completeFollowUp | support.assignFollowUp, support.completeFollowUp and support.listFollowUps |
| requestSupport, acknowledgeRequest | support.sendSupportRequest, support.listSupportRequests and support.acknowledgeSupport |
| setConsent, requestReconnect | consent.getConsent/updateConsent and support.listFamilyLinks/linkFamily/revokeFamily/familyOverview |
| addRegistration | ASHA enrollment and PIN endpoints. Generic credential registration remains demo-only. |
| setOffline, queueCheckIn, syncQueue, setQueueState | ASHA browser connectivity and persisted outbox with retry |
| setAdminUser | Account management remains a demo. Aggregate activity and audit use admin server routes. |
| orbStore state and scripted chat | companion.sendMessage, on-device voice features and recorder level for the mother app. The landing preview uses scripted demo state. |
| services/api/config | Relative app requests via services/http.ts |
  
The real app already has local breathing, garden, journal and display preferences. Credential recovery, wellness playback and spoken companion playback remain demo features. The staff surfaces retain SSE, real care actions and FHIR. The scene runtime belongs to the landing and mother surfaces. Immediate help uses the existing crisis route and offline fallback.
