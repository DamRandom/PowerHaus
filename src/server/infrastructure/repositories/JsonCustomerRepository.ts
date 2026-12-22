import { Customer } from '../../domain/entities/customer';
import { CustomerRepository } from '../../domain/repositories/CustomerRepository';
import { JsonFileStore } from '../storage/JsonFileStore';

function isCustomerArray(data: unknown): data is Customer[] {
  return (
    Array.isArray(data) &&
    data.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as Customer).id === 'string' &&
        typeof (item as Customer).email === 'string' &&
        typeof (item as Customer).firstName === 'string'
    )
  );
}

export class JsonCustomerRepository implements CustomerRepository {
  private readonly store: JsonFileStore<Customer[]>;

  constructor(runtimeFilePath: string) {
    this.store = new JsonFileStore<Customer[]>({
      filePath: runtimeFilePath,
      defaultValue: () => [],
      validate: isCustomerArray,
    });
  }

  async findAll(): Promise<Customer[]> {
    return this.store.read();
  }

  async findById(id: string): Promise<Customer | null> {
    const customers = await this.store.read();
    return customers.find((c) => c.id === id) ?? null;
  }

  async findByEmail(email: string): Promise<Customer | null> {
    const normalized = email.trim().toLowerCase();
    const customers = await this.store.read();
    return customers.find((c) => c.email.toLowerCase() === normalized) ?? null;
  }

  async save(customer: Customer): Promise<Customer> {
    return this.store.update((customers) => {
      const idx = customers.findIndex((c) => c.id === customer.id);
      const next =
        idx >= 0
          ? customers.map((c, i) => (i === idx ? customer : c))
          : [...customers, customer];
      return { nextData: next, result: customer };
    });
  }
}
