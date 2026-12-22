export type CustomerDocumentType = 'DNI' | 'CE' | 'RUC' | 'PASSPORT';

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  documentType?: CustomerDocumentType;
  documentNumber?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomerInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  documentType?: CustomerDocumentType;
  documentNumber?: string;
}
