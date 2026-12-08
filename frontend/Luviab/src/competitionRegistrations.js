export function hasRegisteredForCompetition(registrations, user, competition) {
  const ownerEmail = String(user?.email || '').trim().toLowerCase()
  if (!ownerEmail || !competition) return false

  const competitionId = String(competition.id)
  const competitionName = String(competition.name || '').trim().toLowerCase()

  return registrations.some(registration => {
    if (String(registration.ownerEmail || '').trim().toLowerCase() !== ownerEmail) return false

    if (registration.competitionId != null) {
      return String(registration.competitionId) === competitionId
    }

    // Older profile records predate competitionId; use their saved competition name.
    return String(registration.name || '').trim().toLowerCase() === competitionName
  })
}
