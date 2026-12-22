import crypto from 'node:crypto';
import { Customer } from '../../domain/entities/customer';
import { ConflictError, NotFoundError } from '../../domain/errors';
import { CustomerRepository } from '../../domain/repositories/CustomerRepository';
import { validateCreateCustomerInput } from '../validation/schemas';

export class CustomerService {
  constructor(private readonly customerRepo: CustomerRepository) {}

  async createCustomer(rawInput: unknown): Promise<Customer> {
    const input = validateCreateCustomerInput(rawInput);

    const existing = await this.customerRepo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError(
        'Ya existe un cliente registrado con ese correo electrónico.'
      );
    }

    const now = new Date().toISOString();
    const customer: Customer = {
      id: `cust-${crypto.randomUUID()}`,
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email,
      phone: input.phone,
      ...(input.documentType ? { documentType: input.documentType } : {}),
      ...(input.documentNumber ? { documentNumber: input.documentNumber } : {}),
      createdAt: now,
      updatedAt: now,
    };

    return this.customerRepo.save(customer);
  }

  async findOrCreateByEmail(rawInput: unknown): Promise<Customer> {
    const input = validateCreateCustomerInput(rawInput);
    const existing = await this.customerRepo.findByEmail(input.email);
    if (existing) {
      const updated: Customer = {
        ...existing,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        updatedAt: new Date().toISOString(),
      };
      return this.customerRepo.save(updated);
    }
    return this.createCustomer(input);
  }

  async getCustomerById(id: string): Promise<Customer> {
    const customer = await this.customerRepo.findById(id);
    if (!customer) {
      throw new NotFoundError('Cliente', id);
    }
    return customer;
  }

  async getCustomerByEmail(email: string): Promise<Customer | null> {
    return this.customerRepo.findByEmail(email);
  }
}
