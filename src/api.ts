import type { Loan, LoanInput, Snapshot } from '../shared/loan.ts'

// Готовый транспорт: различает сетевой отказ, HTTP-ошибку и неверный ответ.
export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response
  let text: string
  try {
    response = await fetch(path, options)
    text = await response.text()
  } catch {
    throw new Error('Связь с сервером прервана. Результат действия может быть неизвестен. Восстановите связь и обновите журнал перед ручным повтором.')
  }
  let body: { data?: T; error?: { message?: string } } | null = null
  try { body = JSON.parse(text) } catch { /* Прокси-сервер может вернуть ответ не в формате JSON. */ }
  if (!response.ok) throw new Error(body?.error?.message ?? 'HTTP ' + response.status + '. Проверьте терминал API.')
  if (body === null || typeof body !== 'object' || !('data' in body)) throw new Error('Неожиданный ответ API.')
  return body.data as T
}
export const getSnapshot = (): Promise<Snapshot> => request('/api/loans')

export async function issue(input: LoanInput): Promise<Loan> {
  return request('/api/loans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
}
export async function takeBack(id: string): Promise<Loan> {
  return request('/api/loans/' + encodeURIComponent(id), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'returned' }),
  })
}

