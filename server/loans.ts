import { randomUUID } from 'node:crypto'
import type { Loan, Snapshot } from '../shared/loan.ts'
import { STOCK } from './seed.ts'
import { store } from './store.ts'
import { HttpError } from './http.ts'

// Чтение уже работает. Параметры URL понадобятся только для бонуса Д1.
export async function listLoans(_url: URL): Promise<Snapshot> {
  return { stock: STOCK, loans: await store.list() }
}


export async function createLoan(_body: unknown): Promise<Loan> {
  if (typeof _body !== 'object' || _body === null || Array.isArray(_body)) {
    throw new HttpError(400, 'INVALID_INPUT', 'Ожидается объект с borrower и quantity.')
  }

  const body = _body as Record<string, unknown>
  if (typeof body.borrower !== 'string'
    || body.borrower.trim() === '') {
    throw new HttpError(400, 'INVALID_INPUT', 'Укажите непустое имя.')
  }

  const borrower_name = body.borrower.trim()

  const microphones = body.quantity
  if (typeof microphones !== 'number' ||
    !Number.isInteger(microphones)
    || microphones < 1 || microphones > 3) {
    throw new HttpError(400, 'INVALID_INPUT',
      'Введите целое число микрофонов от 1 до 3.')
  }

  const result = await store.edit(loans => {
    const total_active = loans
      .filter(loan => loan.status === 'active')
      .reduce((sum, loan) => sum + loan.quantity, 0)

    if (STOCK - total_active < microphones) {
      throw new HttpError(409, 'NOT_ENOUGH_STOCK', 'Недостаточно доступных микрофонов.')
    }

    const new_loan: Loan = {
      id: randomUUID(),
      borrower: borrower_name,
      quantity: microphones,
      status: 'active'
    }

    loans.push(new_loan)
    return new_loan
  })

  return result
}

// А2: возврат оборудования и повторный запрос.
export async function returnLoan(_id: string, _body: unknown): Promise<Loan> {
  if (typeof _body !== 'object'
    || _body === null
    || Array.isArray(_body)
  ) {
    throw new HttpError(400, 'INVALID_RETURN', 'Ожидается объект со status "returned".')
  }

  const body = _body as Record<string, unknown>
  if (body.status !== 'returned') {
    throw new HttpError(400, 'INVALID_RETURN', 'Ожидается объект со status "returned".')
  }


  const result = await store.edit(loans => {
    const loan_by_id = loans.find(loan => loan.id === _id)

    if (loan_by_id === undefined) {
      throw new HttpError(404, 'NOT_FOUND', 'Такой записи нет')
    }

    loan_by_id.status = 'returned'

    return loan_by_id
  })

  return result
}

