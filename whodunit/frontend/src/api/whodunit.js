import client from './client'

export const authApi = {
  login: (username, password) => client.post('/auth/login', { username, password }).then((r) => r.data),
  register: (username, password) => client.post('/auth/register', { username, password }).then((r) => r.data)
}

export const casesApi = {
  list: () => client.get('/cases').then((r) => r.data),
  get: (id) => client.get(`/cases/${id}`).then((r) => r.data),
  create: (theme, difficulty) => client.post('/cases', { theme, difficulty }).then((r) => r.data),
  ask: (id, suspectId, question) => client.post(`/cases/${id}/ask`, { suspectId, question }).then((r) => r.data),
  accuse: (id, suspectId) => client.post(`/cases/${id}/accuse`, { suspectId }).then((r) => r.data),
  timeout: (id) => client.post(`/cases/${id}/timeout`).then((r) => r.data),
  saveNotes: (id, notes) => client.put(`/cases/${id}/notes`, { notes })
}

export const leaderboardApi = {
  top: (top = 10) => client.get('/leaderboard', { params: { top } }).then((r) => r.data)
}

export const profileApi = {
  get: () => client.get('/profile').then((r) => r.data)
}
