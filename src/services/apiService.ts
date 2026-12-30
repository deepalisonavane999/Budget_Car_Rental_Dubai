/**
 * Budget Rent A Car UAE API Client
 */

export interface ApiResponse<T = any> {
  success: boolean;
  error: string | null;
  result: T;
}

export interface ContactCardItem {
  id: number | null;
  type: number;
  cardNoLastFourDigits: string;
  expiry: string;
  nameOnCard: string;
  bankName?: string | null;
  cardNo?: string;
}

export interface CustomerDetailResult {
  id: number;
  tenantId?: number;
  firstName?: string | null;
  lastName?: string | null;
  name?: string | null;
  email?: string | null;
  mobileNo?: string | null;
  contactCategory?: number | null;
  locationId?: number | null;
  nationality?: string | null;
  dateOfBirth?: string | null;
  gender?: number | null;
  address?: {
    addressLine1?: string | null;
    city?: string | null;
    country?: string | null;
    zipCode?: string | null;
    state?: string | null;
  } | null;
  identityDocuments?: any[];
  contactCards?: ContactCardItem[];
}

export interface AgreementItem {
  id: number;
  agreementNo: string;
  bookingNo?: string;
  agreementNoPrefix?: string;
  agreementNoMain?: number;
  agreementNoSub?: number;
  startDate: string;
  endDate: string;
  pickupLocationId?: number | null;
  tariffGroupId?: number | null;
  tariffCardId?: number | null;
  vehicleId?: number | null;
  customerId: number;
  driverId: number;
  agreementStatus: string;
  bookingStatus?: string;
  totalCharges?: number | null;
  notes?: string | null;
  documents?: any[];
  manualAgreementNo?: string | null;
  agreementType?: number;
  pickupLocation?: string;
  closingLocation?: string;
  returnLocation?: string;
  location?: string;
  plateNo?: string;
  vehicleType?: string | null;
  vehicle?: any;
  customer?: {
    id: number;
    name: string;
    email?: string | null;
    mobileNo?: string | null;
    isVip?: boolean;
  };
  vehicleGroup?: {
    id: number;
    name: string | null;
    groupNo: string | null;
    description: string | null;
  };
  vehicleGroupId?: number;
}

export interface BookingItem {
  id: number;
  agreementNo?: string;
  bookingNo?: string;
  manualAgreementNo?: string | null;
  bookingRefNo?: string | null;
  startDate: string;
  endDate: string;
  bookingStatus: string;
  agreementStatus?: string;
  totalCharges?: number | null;
  location?: string;
  locationId?: number;
  pickupLocation?: string;
  closingLocation?: string | null;
  returnLocation?: string | null;
  notes?: string | null;
  customerId?: number;
  vehicleId?: number | null;
  vehicleGroupId?: number;
  vehicleType?: string | null;
  vehicle?: {
    id?: number;
    make?: string | null;
    model?: string | null;
    plateNo?: string | null;
    year?: number | null;
    color?: string | null;
    [key: string]: any;
  } | null;
  customer?: {
    id: number;
    name: string;
    email?: string | null;
    mobileNo?: string | null;
  };
  vehicleGroup?: {
    id: number;
    name: string | null;
    groupNo?: string | null;
    description?: string | null;
  } | null;
}

export interface VoucherItem {
  id: number;
  type: number;
  voucherTypesName: string;
  voucherSubTypeId?: number | null;
  voucherSubTypeName?: string | null;
  voucherNo: string;
  date: string;
  amount: number;
  tax?: number | null;
  allocatedAmount?: number | null;
  isClosed?: boolean;
  dueAmount?: number;
  statusText?: string | null;
  url?: string | null;
  notes?: string | null;
}

export interface InvoiceLineItem {
  id: number;
  voucherId?: number;
  srNo?: number;
  description?: string;
  chargesTypeId?: number;
  chargesType?: {
    id: number;
    name: string;
    detail?: string | null;
    code?: string | null;
  } | null;
  vehicleId?: number;
  vehicle?: {
    plateNo?: string;
    make?: string;
    id?: number;
  } | null;
  quantity?: number;
  credit?: number;
  debit?: number;
  tax?: number;
  taxable?: boolean;
  price?: number;
}

export interface InvoiceResult {
  id: number;
  voucherNo: string;
  date: string;
  amount: number;
  tax?: number;
  discount?: number;
  notes?: string;
  agreementId?: number;
  contactId?: number;
  voucherLines?: InvoiceLineItem[];
}

export interface DepositItem {
  id: number;
  type: number;
  voucherNo: string;
  amount?: number;
  amountUsed: number;
  amountRefunded: number;
  amountRemaining: number;
  date: string;
  isClosed?: boolean;
  notes?: string | null;
  status?: number;
  statusName?: string;
  statusText?: string;
  voucherTypesName?: string;
  isAuthorized?: boolean;
  url?: string | null;
}

export interface StatementEntryItem {
  id: number;
  voucherNo?: string | null;
  type?: number;
  typeName?: string | null;
  subType?: number;
  subTypeText?: string | null;
  date?: string | null;
  notes?: string | null;
  debit?: number | null;
  credit?: number | null;
  runningBalance?: number | null;
  fromDate?: string | null;
  toDate?: string | null;
  description?: string | null;
  status?: number;
  statusName?: string | null;
  refNo?: string | null;
  link?: string | null;
  agreementId?: number | null;
  agreementNo?: string | null;
  voucherId?: number | null;
  vehicleId?: number | null;
  allocations?: string | null;
  agreement?: {
    id?: number;
    agreementNo?: string | null;
    manualAgreementNo?: string | null;
    vehicle?: {
      plateNo?: string | null;
      modelYear?: string | null;
      exteriorColor?: string | null;
    } | null;
  } | null;
}

export interface StatementOfAccountsResult {
  beginningBalance?: number | null;
  endingBalance?: number | null;
  currentBalance?: number | null;
  statement?: StatementEntryItem[] | null;
}

export interface TrafficFineItem {
  tenantId?: number;
  fineNo: string;
  server?: string;
  authority: string;
  fineDateTime: string;
  originalAmount?: number;
  amount: number;
  surcharge?: number;
  amountWithSurcharge?: number;
  plateNo?: string;
  plateInfo?: string;
  plateSource?: string | null;
  fineDescription?: string | null;
  location?: string | null;
  blackPoints?: number | null;
  agreementId?: number | null;
  isPaid?: boolean;
}

export interface TollRecordItem {
  id: number;
  transactionId?: number | null;
  transactionPostDate?: string | null;
  tripDateTime?: string | null;
  server?: number | null;
  plateTagNo?: number | null;
  plateCode?: string | null;
  plateNo?: string | null;
  plateState?: string | null;
  tollGateLocationEN?: string | null;
  tollGateDirectionEN?: string | null;
  amount: number;
  surcharge?: number | null;
  amountWithSurcharge?: number | null;
  agreementId?: number | null;
  vehicleId?: number | null;
  invoiceId?: number | null;
  agreementNo?: string | null;
  contactId?: number | null;
  contactName?: string | null;
  driverName?: string | null;
  salikAccountId?: number | null;
}

export interface TollQueryResult {
  count: number;
  amount: number;
  error?: string | null;
  tolls: TollRecordItem[];
}

export interface MakeModelItem {
  id: number;
  name: string;
  nameLang?: string | null;
  makeId: number;
  makes?: {
    id: number;
    name: string;
  } | null;
}

export interface VehicleSpecificationItem {
  id: number;
  title: string;
  subtitle?: string | null;
  vehicleGroupId?: number | null;
  vehicleGroup?: {
    id: number;
    name?: string | null;
    description?: string | null;
  } | null;
  variantId?: number | null;
  variant?: {
    id: number;
    name?: string | null;
    modelId?: number | null;
  } | null;
  year?: number | null;
  seats?: number | null;
}

export interface GetVehiclesParams {
  pageNumber?: number;
  pageSize?: number;
  vehicleGroupId?: number;
  plateNo?: string;
  fleetCode?: string;
  chassisNo?: string;
  locationId?: number;
  modelYear?: string;
  fleetType?: number;
  modelId?: number;
  makeId?: number;
  specifications?: number;
  status?: number;
}

export interface VehicleItem {
  id?: number;
  fleetCode: number;
  plateNo: string;
  modelId: number;
  modelYear: string;
  statusId: string;
  status?: string;
  kMs: number;
  tariffGroupId?: number;
  tariffGroupTitle?: string;
  locationId?: number;
  locationName?: string;
  vehicleGroupId?: number;
  vehicleGroupName?: string;
  chassisNo?: string;
  make?: string;
  model?: string;
  variant?: string;
  exteriorColor?: string;
  fuelLevel?: number;
  isBooked?: boolean;
  registrationDate?: string;
  nextRegistrationDate?: string;
  insuranceDate?: string;
  nextInsuranceDate?: string;
  insurancePolicyNo?: string;
  eTag?: string;
}

export interface AccidentResult {
  id: number;
  accidentDateTime: string;
  vehicleId: number;
  movementId: number;
  whosFault?: number;
  isPoliceReport?: boolean;
  policeReportNo?: string;
  state?: string;
  excessAmount?: number;
  invoiceId?: number;
  calcDetail?: string;
  movement?: {
    refNo?: string;
    contact?: {
      id: number;
      name: string;
    };
  };
  documents?: Array<{
    id: number;
    name: string;
    url: string;
    guid?: string;
    documentType?: number;
    accidentId?: number;
  }>;
}

export interface LocationItem {
  id: number;
  tenantId: number;
  code: string;
  name: string;
  area?: string;
  city?: string;
  province?: string;
  inActive?: boolean;
  contactNo?: string;
}

export interface VehicleGroupItem {
  id: number;
  name: string;
  description?: string | null;
  groupNo?: string | null;
}

export interface ChargeSettingItem {
  id: number;
  module: number;
  order: number;
  chargesTypeId: number;
  rateTypeId: number | null;
  isMandatory: boolean;
  taxable: boolean;
  applyOnClosing?: boolean;
  chargesType?: {
    id: number;
    name: string;
    code: string;
  };
  rateType?: {
    id: number;
    name: string;
  } | null;
}

export const RATE_TYPES_ENUM = [
  { id: 1, name: 'PerDay', label: 'Per Day', shortLabel: '/Day' },
  { id: 2, name: 'PerWeek', label: 'Per Week', shortLabel: '/Week' },
  { id: 3, name: 'PerMonth', label: 'Per Month', shortLabel: '/Month' },
  { id: 6, name: 'OneTime', label: 'One Time', shortLabel: 'One Time' },
] as const;

export type RateTypeId = (typeof RATE_TYPES_ENUM)[number]['id'];

export interface LoadTariffRequest {
  StartDate: string;
  EndDate: string;
  LocationId: number;
  VehicleGroupId: number;
  RateTypeId: number;
}

export interface LoadTariffChargeItem {
  id?: number;
  agreementId?: number;
  order?: number;
  chargesTypeId: number;
  rateTypeId: number;
  rate: number;
  discountPercent?: number;
  excessRate?: number;
  limit?: number;
  included?: boolean;
  accepted?: boolean;
  units?: number;
  notes?: string | null;
  charges?: number;
  tax?: number;
  applyOnClosing?: boolean;
  isMandatory?: boolean;
  taxable?: boolean;
  chargesType?: { id: number; name: string } | null;
  rateType?: { id: number; name: string } | null;
}

export interface LoadTariffResult {
  tariffFound: boolean;
  tariffCardId?: number | null;
  tariffPlanId?: number | null;
  hours?: number;
  days?: number;
  months?: number;
  weekEndOrHolidayDays?: number;
  charges?: LoadTariffChargeItem[];
}

export interface CreateContactPayload {
  firstName: string;
  lastName: string;
  email: string;
  mobileNo: string;
  locationId: number;
  nationality?: string | null;
  dateOfBirth?: string | null;
  gender?: number | null;
  address?: {
    addressLine1?: string | null;
    city?: string | null;
    country?: string | null;
    zipCode?: string | null;
    state?: string | null;
  };
}

export interface UpdateCustomerPayload extends CreateContactPayload {
  id: number;
}

export interface BookingTransactionPayload {
  amount: number;
  skipBookingGewayPayment: boolean;
  currency: string;
  booking: {
    id?: number;
    bookingNo?: string;
    locationId: number;
    bookingType: number;
    bookingRefNo?: string;
    airline?: string | null;
    closingLocationId: number;
    discount: number;
    flightNo?: string | null;
    pickupLocationId?: number | null;
    pickupLocationAddress?: string;
    bookingConfirmationNumber?: string;
    notes?: string;
    startDate: string;
    endDate: string;
    tariffGroupId?: number | null;
    tax: number;
    taxPercent: number;
    terminal?: string | null;
    totalCharges: number;
    advance: number;
    customerId: number;
    customer: {
      email?: string | null;
      firstName: string;
      lastName: string;
      mobileNo: string;
      nationality?: string | null;
      dateOfBirth?: string | null;
      gender?: number | null;
      tariffCardId?: number | null;
      tariffPlanId?: number | null;
      locationId?: number | null;
      address?: {
        addressLine1?: string | null;
        city?: string | null;
        country?: string | null;
        zipCode?: string | null;
        state?: string | null;
      } | null;
    };
    charges: Array<{
      order: number;
      chargesTypeId: number;
      rateTypeId: number;
      rate: number;
      units: number;
      charges: number;
      applyOnClosing: boolean;
      isMandatory: boolean;
      accepted: boolean;
      included: boolean;
      excessRate: number;
      limit: number;
      discountPercent: number;
      chargesType?: any;
      rateType?: any;
      tariff?: any[];
      notes?: string;
      tax: number;
      taxable: boolean;
    }>;
  };
}

export type CXPulseTicketType = 'Enquiry' | 'Request' | 'Complaint';
export type CXPulseTicketPriority = 'low' | 'medium' | 'high' | 'critical';

export interface CXPulseCreateTicketPayload {
  subject: string;
  company?: string;
  type?: CXPulseTicketType;
  priority?: CXPulseTicketPriority;
  description?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  externalRef?: string;
}

export interface CXPulseTicketSummary {
  ticketNumber: string;
  externalRef?: string;
  type?: string;
  status: string;
  priority?: string;
  subject?: string;
  department?: string;
  createdAt?: string;
  closedAt?: string;
  slaDueAt?: string;
  slaBreached?: boolean;
}

export interface CXPulseTicketDetails extends CXPulseTicketSummary {
  description?: string;
  resolution?: string;
  company?: string;
  category?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  source?: string;
  direction?: string;
  escalationLevel?: number;
  satisfactionRating?: number;
  satisfactionComment?: string;
  updatedAt?: string;
}

export type FunnelFlowNewUsed = 'NEW' | 'USED';

export interface FunnelFlowLeadHistoryItem {
  from?: string;
  to: string;
  at: string;
  by?: string;
  channel?: string;
}

export interface FunnelFlowCreateLeadPayload {
  referenceId: string;
  company?: string;
  department?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  source?: string;
  model?: string;
  newUsed?: FunnelFlowNewUsed | '';
  branch?: string;
  remarks?: string;
  dealValue?: number;
}

export interface FunnelFlowCreateLeadResponse {
  id: string;
  referenceId: string;
  created: boolean;
}

export interface FunnelFlowLead {
  id: string;
  referenceId?: string;
  company?: string;
  department?: string;
  leadGroup?: string;
  pipeline?: string;
  stage?: string;
  outcome?: 'WON' | 'LOST' | string;
  closed?: boolean;
  score?: number;
  assignedAgent?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  model?: string;
  newUsed?: FunnelFlowNewUsed | string;
  branch?: string;
  source?: string;
  remarks?: string;
  dealValue?: number;
  createdAt?: string;
  updatedAt?: string;
  availableStages?: string[];
  history?: FunnelFlowLeadHistoryItem[];
}

export class BudgetApiService {
  private baseUrl: string;

  constructor() {
    // All API requests route through same-origin server-side proxies (/api/*.js on Vercel, vite proxy locally).
    // Secrets (SPEED_API_KEY, SPEED_API_CODE, CXPULSE_API_KEY, FUNNELFLOW_API_KEY) are injected strictly on the server.
    this.baseUrl = '/speed-api/';
  }

  private buildUrl(endpoint: string): string {
    const cleanBase = this.baseUrl.endsWith('/') ? this.baseUrl : `${this.baseUrl}/`;
    return `${cleanBase}${endpoint}`;
  }

  private async request<T>(endpoint: string, body: Record<string, any> = {}): Promise<ApiResponse<T>> {
    const url = this.buildUrl(endpoint);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        return {
          success: false,
          error: `HTTP ${response.status}`,
          result: null as any,
        };
      }

      const json: ApiResponse<T> = await response.json();
      return json;
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error',
        result: null as any,
      };
    }
  }

  public async getCustomerDetail(params: {
    mobileNo?: string;
    email?: string;
  }): Promise<ApiResponse<CustomerDetailResult>> {
    const payload: Record<string, any> = {};
    if (params.mobileNo) {
      let m = params.mobileNo;
      // If it starts with a space (due to unencoded '+' in URL query params decoded as space), restore '+'
      if (m.startsWith(' ')) {
        m = '+' + m.trim();
      } else {
        m = m.trim();
      }
      // If standard UAE 12-digit number starting with 971 without '+', prepend '+'
      if (/^971\d+$/.test(m)) {
        m = '+' + m;
      }
      payload.MobileNo = m;
    }
    if (params.email) payload.Email = params.email.trim();
    return this.request<CustomerDetailResult>('GetCustomerDetailByEmailOrMobileNo', payload);
  }

  public async getVouchers(params: {
    customerId?: number;
    agreementNo?: string;
    fromDate?: string;
    toDate?: string;
    dateRangeEnable?: boolean;
    voucherTypesId?: number;
    status?: number;
  }): Promise<ApiResponse<{ totalCount: number; items: VoucherItem[] }>> {
    const payload: Record<string, any> = {};
    if (params.customerId !== undefined && !isNaN(params.customerId) && params.customerId > 0) {
      payload.CustomerId = params.customerId;
    }
    if (params.agreementNo) payload.AgreementNo = params.agreementNo;
    if (params.fromDate) payload.FromDate = params.fromDate;
    if (params.toDate) payload.ToDate = params.toDate;
    if (params.dateRangeEnable !== undefined) payload.DateRangeEnable = params.dateRangeEnable;
    if (params.voucherTypesId !== undefined) payload.VoucherTypesId = params.voucherTypesId;
    if (params.status !== undefined) payload.Status = params.status;
    return this.request<{ totalCount: number; items: VoucherItem[] }>('GetVouchers', payload);
  }

  public async getInvoice(voucherNo: string): Promise<ApiResponse<InvoiceResult>> {
    return this.request<InvoiceResult>('GetInvoice', { VoucherNo: voucherNo });
  }

  public async getDeposit(params: {
    customerId?: number;
    agreementNo?: string;
  }): Promise<ApiResponse<{ totalCount: number; items: DepositItem[] }>> {
    const payload: Record<string, any> = {};
    if (params.customerId !== undefined && !isNaN(params.customerId) && params.customerId > 0) {
      payload.CustomerId = params.customerId;
    }
    if (params.agreementNo) payload.AgreementNo = params.agreementNo;
    return this.request<{ totalCount: number; items: DepositItem[] }>('GetDeposit', payload);
  }

  public async getTrafficFines(params: {
    fineNo?: string;
    customerId?: number;
    agreementNo?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<ApiResponse<{ totalCount: number; items: TrafficFineItem[] }>> {
    const payload: Record<string, any> = {};
    if (params.fineNo) payload.FineNo = params.fineNo;
    if (params.customerId !== undefined && !isNaN(params.customerId) && params.customerId > 0) {
      payload.CustomerId = params.customerId;
    }
    if (params.agreementNo) payload.AgreementNo = params.agreementNo;
    if (params.fromDate) payload.FromDate = params.fromDate;
    if (params.toDate) payload.ToDate = params.toDate;
    return this.request<{ totalCount: number; items: TrafficFineItem[] }>('GetTrafficFines', payload);
  }

  public async getVehicles(
    params: GetVehiclesParams = {}
  ): Promise<ApiResponse<{ totalCount: number; items: VehicleItem[] }>> {
    const payload: Record<string, any> = {
      PageNumber: params.pageNumber ?? 1,
    };
    if (params.pageSize) {
      payload.PageSize = params.pageSize;
    }
    if (params.vehicleGroupId !== undefined && params.vehicleGroupId > 0) {
      payload.VehicleGroupId = params.vehicleGroupId;
    }
    if (params.plateNo && params.plateNo.trim()) {
      payload.PlateNo = params.plateNo.trim();
    }
    if (params.fleetCode && params.fleetCode.trim()) {
      payload.FleetCode = params.fleetCode.trim();
    }
    if (params.chassisNo && params.chassisNo.trim()) {
      payload.ChassisNo = params.chassisNo.trim();
    }
    if (params.locationId !== undefined && params.locationId > 0) {
      payload.LocationId = params.locationId;
    }
    if (params.modelYear && params.modelYear.trim()) {
      payload.ModelYear = params.modelYear.trim();
    }
    if (params.fleetType !== undefined && params.fleetType > 0) {
      payload.FleetType = params.fleetType;
    }
    if (params.modelId !== undefined && params.modelId > 0) {
      payload.ModelId = params.modelId;
    }
    if (params.makeId !== undefined && params.makeId > 0) {
      payload.MakeId = params.makeId;
    }
    if (params.specifications !== undefined && params.specifications > 0) {
      payload.Specifications = params.specifications;
    }
    if (params.status !== undefined && params.status > 0) {
      payload.Status = params.status;
    }
    return this.request<{ totalCount: number; items: VehicleItem[] }>('GetVehicles', payload);
  }

  public async getStatementOfAccounts(params: {
    contactId: number;
    fromDate?: string;
    toDate?: string;
  }): Promise<ApiResponse<StatementOfAccountsResult>> {
    const payload: Record<string, any> = {
      ContactId: params.contactId,
    };
    if (params.fromDate) payload.FromDate = params.fromDate;
    if (params.toDate) payload.ToDate = params.toDate;
    return this.request<StatementOfAccountsResult>('GetStatementOfAccounts', payload);
  }

  public async getBookings(params: {
    customerId?: number;
    status?: string;
    bookingNo?: string;
    bookingConfirmationNumber?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<ApiResponse<{ totalCount: number; items: BookingItem[] }>> {
    const payload: Record<string, any> = {};

    if (typeof params.customerId === 'number' && !isNaN(params.customerId) && params.customerId > 0) {
      payload.CustomerId = params.customerId;
    }
    if (params.bookingNo && params.bookingNo.trim()) {
      payload.BookingNo = params.bookingNo.trim();
    }
    if (params.bookingConfirmationNumber && params.bookingConfirmationNumber.trim()) {
      payload.BookingConfirmationNumber = params.bookingConfirmationNumber.trim();
    }
    if (params.status && params.status !== 'all' && params.status !== 'NA') {
      payload.BookingStatus = params.status;
    }
    if (params.fromDate) {
      payload.FromDate = params.fromDate;
    }
    if (params.toDate) {
      payload.ToDate = params.toDate;
    }

    return this.request<{ totalCount: number; items: BookingItem[] }>(
      'GetBookingByDifferentFilters',
      payload
    );
  }

  public async getAgreements(params: {
    customerId?: number;
    status?: string;
    agreementNo?: string;
    manualAgreementNo?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<ApiResponse<{ totalCount: number; items: AgreementItem[] }>> {
    const payload: Record<string, any> = {};

    if (typeof params.customerId === 'number' && !isNaN(params.customerId) && params.customerId > 0) {
      payload.CustomerId = params.customerId;
    }
    if (params.agreementNo && params.agreementNo.trim()) {
      payload.AgreementNo = params.agreementNo.trim();
    }
    if (params.manualAgreementNo && params.manualAgreementNo.trim()) {
      payload.ManualAgreementNo = params.manualAgreementNo.trim();
    }
    if (params.status && params.status !== 'all') {
      const normalizedStatus = params.status.trim();
      payload.Status = normalizedStatus.toLowerCase() === 'active' ? 'Open' : normalizedStatus;
    }
    // Speed Auto GetAgreementByDifferentFilters only applies date filtering when BOTH FromDate and ToDate are provided
    if (params.fromDate && params.toDate) {
      payload.FromDate = params.fromDate;
      payload.ToDate = params.toDate;
    } else if (params.fromDate) {
      payload.FromDate = params.fromDate;
      payload.ToDate = '2099-12-31T23:59:59';
    } else if (params.toDate) {
      payload.FromDate = '2000-01-01T00:00:00';
      payload.ToDate = params.toDate;
    }

    return this.request<{ totalCount: number; items: AgreementItem[] }>(
      'GetAgreementByDifferentFilters',
      payload
    );
  }

  public async getAccident(params: {
    plateNo?: string;
    customerId?: number;
    policeReportNo?: string;
  }): Promise<ApiResponse<AccidentResult>> {
    const payload: Record<string, any> = {};
    if (params.plateNo) payload.PlateNo = params.plateNo;
    if (params.customerId !== undefined && !isNaN(params.customerId) && params.customerId > 0) {
      payload.CustomerId = params.customerId;
    }
    if (params.policeReportNo) payload.PoliceReportNo = params.policeReportNo;
    const res = await this.request<AccidentResult>('GetAccident', payload);
    if (!res.success && res.error && (res.error.includes('Data is Null') || res.error.includes('Null values'))) {
      return {
        success: false,
        error: `No accident or police report on file for vehicle ${params.plateNo || ''} (Clean vehicle record).`,
        result: null,
      };
    }
    return res;
  }

  public async getSalikTolls(plateNo: string): Promise<ApiResponse<TollQueryResult>> {
    return this.request<TollQueryResult>('GetSalikTolls', { PlateNo: plateNo.trim() });
  }

  public async getDarbTolls(plateNo: string): Promise<ApiResponse<TollQueryResult>> {
    return this.request<TollQueryResult>('GetDarbTolls', { PlateNo: plateNo.trim() });
  }

  public async createBooking(payload: BookingTransactionPayload): Promise<ApiResponse<any>> {
    return this.request<any>('CreateBooking', payload);
  }

  public async updateBooking(payload: BookingTransactionPayload): Promise<ApiResponse<any>> {
    return this.request<any>('UpdateBooking', payload);
  }

  public async cancelBooking(params: { bookingNo: string; reason: string }): Promise<ApiResponse<null>> {
    return this.request<null>('CancelBooking', {
      bookingNo: params.bookingNo,
      reason: params.reason,
    });
  }

  public async updateCustomerContactCards(params: {
    contactId: number;
    contactCards: ContactCardItem[];
  }): Promise<ApiResponse<ContactCardItem[]>> {
    const formattedCards = params.contactCards.map((card) => {
      const lastFour = card.cardNoLastFourDigits || '1808';
      let formattedExpiry = card.expiry || '2030-12-23';
      if (formattedExpiry.includes('T')) {
        formattedExpiry = formattedExpiry.split('T')[0];
      }
      return {
        id: card.id ? Number(card.id) : null,
        type: card.type || 1,
        cardNoLastFourDigits: lastFour,
        expiry: formattedExpiry,
        nameOnCard: card.nameOnCard || '',
        bankName: card.bankName || 'Issuing Bank',
        cardNo: card.cardNo || `400000000000${lastFour}`,
      };
    });

    return this.request<ContactCardItem[]>('UpdateCustomerContactCards', {
      contactId: params.contactId,
      ContactCards: formattedCards,
    });
  }

  public async confirmBooking(bookingNo: string): Promise<ApiResponse<null>> {
    return this.request<null>('ConfirmBooking', { bookingNo });
  }

  public async createContact(payload: CreateContactPayload): Promise<ApiResponse<number | null>> {
    return this.request<number | null>('CreateContact', payload);
  }

  public async updateCustomer(payload: UpdateCustomerPayload): Promise<ApiResponse<number | null>> {
    return this.request<number | null>('UpdateContact', payload);
  }

  public async getLocations(
    pageNumber = 1,
    pageSize = 20
  ): Promise<ApiResponse<{ items: LocationItem[] }>> {
    return this.request<{ items: LocationItem[] }>('GetLocations', {
      pageNumber,
      pageSize,
    });
  }

  public async getChargesSettings(): Promise<ApiResponse<ChargeSettingItem[]>> {
    return this.request<ChargeSettingItem[]>('GetChargesSettings', {});
  }

  public async loadTariff(params: LoadTariffRequest): Promise<ApiResponse<LoadTariffResult>> {
    return this.request<LoadTariffResult>('LoadTariff', params);
  }

  private allVehicleGroupsCache: VehicleGroupItem[] | null = null;
  private allVehicleGroupsPromise: Promise<ApiResponse<{ totalCount: number; items: VehicleGroupItem[] }>> | null = null;
  private makeAndModelCache: MakeModelItem[] | null = null;
  private makeAndModelPromise: Promise<ApiResponse<{ totalCount: number; items: MakeModelItem[] }>> | null = null;
  private vehicleSpecsCache = new Map<string, VehicleSpecificationItem[]>();
  private vehicleSpecsPromises = new Map<string, Promise<ApiResponse<{ totalCount: number; items: VehicleSpecificationItem[] }>>>();

  public async getVehicleGroups(
    pageNumber = 1,
    pageSize = 20
  ): Promise<ApiResponse<{ totalCount: number; items: VehicleGroupItem[] }>> {
    const isFullFetch = pageNumber === 1 && pageSize >= 50;

    // Return cached complete list instantly when fetching full dropdown set
    if (isFullFetch && this.allVehicleGroupsCache) {
      return {
        success: true,
        error: null,
        result: {
          totalCount: this.allVehicleGroupsCache.length,
          items: this.allVehicleGroupsCache,
        },
      };
    }

    // Reuse in-flight full fetch so simultaneous callers never fire duplicate page bursts
    if (isFullFetch && this.allVehicleGroupsPromise) {
      return this.allVehicleGroupsPromise;
    }

    const run = async (): Promise<ApiResponse<{ totalCount: number; items: VehicleGroupItem[] }>> => {
      const firstRes = await this.request<{ totalCount: number; items: VehicleGroupItem[] }>(
        'GetVehicleGroups',
        { PageNumber: pageNumber, PageSize: pageSize, pageSize }
      );

      if (
        isFullFetch &&
        firstRes.success &&
        firstRes.result?.items &&
        firstRes.result.items.length > 0
      ) {
        const firstItems = firstRes.result.items;
        const totalCount = firstRes.result.totalCount || firstItems.length;
        let combined = [...firstItems];

        // Backend GetVehicleGroups caps each page to 10 items — fetch remaining pages in gentle batches of 4
        // so we don't saturate the browser's connection pool and stall GetVehicles
        if (firstItems.length < totalCount) {
          const perPage = firstItems.length;
          const totalPages = Math.min(25, Math.ceil(totalCount / perPage));
          const pageNumbers = Array.from({ length: totalPages - 1 }, (_, i) => i + 2);
          const BATCH_SIZE = 4;
          for (let i = 0; i < pageNumbers.length; i += BATCH_SIZE) {
            const batch = pageNumbers.slice(i, i + BATCH_SIZE);
            const batchResponses = await Promise.all(
              batch.map((p) =>
                this.request<{ totalCount: number; items: VehicleGroupItem[] }>(
                  'GetVehicleGroups',
                  { PageNumber: p, PageSize: perPage, pageSize: perPage }
                )
              )
            );
            for (const r of batchResponses) {
              if (r.success && r.result?.items?.length) {
                combined.push(...r.result.items);
              }
            }
          }
        }

        const seen = new Set<number>();
        const uniqueSorted = combined
          .filter((g) => {
            if (!g || !g.id || seen.has(g.id)) return false;
            seen.add(g.id);
            return true;
          })
          .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

        this.allVehicleGroupsCache = uniqueSorted;
        return {
          success: true,
          error: null,
          result: {
            totalCount: uniqueSorted.length,
            items: uniqueSorted,
          },
        };
      }

      return firstRes;
    };

    if (isFullFetch) {
      this.allVehicleGroupsPromise = run().finally(() => {
        this.allVehicleGroupsPromise = null;
      });
      return this.allVehicleGroupsPromise;
    }

    return run();
  }

  public async getMakeAndModel(
    pageNumber = 1,
    pageSize = 500
  ): Promise<ApiResponse<{ totalCount: number; items: MakeModelItem[] }>> {
    const isFullFetch = pageNumber === 1 && pageSize >= 500;
    if (isFullFetch && this.makeAndModelCache) {
      return {
        success: true,
        error: null,
        result: {
          totalCount: this.makeAndModelCache.length,
          items: this.makeAndModelCache,
        },
      };
    }
    if (isFullFetch && this.makeAndModelPromise) {
      return this.makeAndModelPromise;
    }

    const req = this.request<{ totalCount: number; items: MakeModelItem[] }>(
      'GetMakeAndModel',
      { PageNumber: pageNumber, PageSize: pageSize }
    ).then((res) => {
      if (isFullFetch && res.success && res.result?.items?.length) {
        this.makeAndModelCache = res.result.items;
      }
      return res;
    });

    if (isFullFetch) {
      this.makeAndModelPromise = req.finally(() => {
        this.makeAndModelPromise = null;
      });
      return this.makeAndModelPromise;
    }
    return req;
  }

  public async getVehicleSpecifications(
    vehicleGroupId?: number
  ): Promise<ApiResponse<{ totalCount: number; items: VehicleSpecificationItem[] }>> {
    const cacheKey = vehicleGroupId !== undefined && vehicleGroupId > 0 ? String(vehicleGroupId) : 'all';
    const cached = this.vehicleSpecsCache.get(cacheKey);
    if (cached) {
      return {
        success: true,
        error: null,
        result: {
          totalCount: cached.length,
          items: cached,
        },
      };
    }
    const inflight = this.vehicleSpecsPromises.get(cacheKey);
    if (inflight) {
      return inflight;
    }

    const payload: Record<string, any> = {};
    if (vehicleGroupId !== undefined && vehicleGroupId > 0) {
      payload.VehicleGroupId = vehicleGroupId;
    }
    const req = this.request<{ totalCount: number; items: VehicleSpecificationItem[] }>(
      'GetVehicleSpecification',
      payload
    )
      .then((res) => {
        if (res.success && res.result?.items) {
          this.vehicleSpecsCache.set(cacheKey, res.result.items);
        }
        return res;
      })
      .finally(() => {
        this.vehicleSpecsPromises.delete(cacheKey);
      });

    this.vehicleSpecsPromises.set(cacheKey, req);
    return req;
  }

  /**
   * CXPulse Integration APIs (key injected server-side by /api/cxpulse-proxy)
   */
  private getCXPulseBaseUrl(): string {
    return '/cxpulse-api/api/integration/v1';
  }

  private extractCXPulseError(data: any, fallback: string): string {
    if (data?.errors && typeof data.errors === 'object') {
      const details = Object.values(data.errors)
        .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
        .join('; ');
      if (details) return details;
    }
    return data?.message || data?.error || fallback;
  }

  public async createCXPulseTicket(
    payload: CXPulseCreateTicketPayload
  ): Promise<{ success: boolean; data?: CXPulseTicketSummary; error?: string }> {
    const endpoint = `${this.getCXPulseBaseUrl()}/tickets`;

    // Build request body preserving exact required parameter names & casing
    const body: Record<string, string> = {
      subject: payload.subject.replace(/[\r\n]+/g, ' ').trim().slice(0, 255),
    };

    const description = payload.description?.trim();
    if (description) body.description = description.slice(0, 2000);

    body.type = payload.type || 'Complaint';
    body.priority = payload.priority || 'medium';

    // Per CXPulse Integration API (BRAC / Genesys): company is bound to the API key; only send if explicitly specified
    const company = payload.company?.trim();
    if (company) body.company = company.slice(0, 50);

    const customerName = payload.customerName?.trim();
    if (customerName) body.customerName = customerName.slice(0, 255);

    const customerPhone = payload.customerPhone?.trim();
    if (customerPhone) body.customerPhone = customerPhone.slice(0, 40);

    const customerEmail = payload.customerEmail?.trim();
    if (customerEmail) body.customerEmail = customerEmail.slice(0, 255);

    const externalRef = payload.externalRef?.trim();
    if (externalRef) body.externalRef = externalRef.slice(0, 100);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        return {
          success: false,
          error: this.extractCXPulseError(data, `HTTP ${res.status}: Failed to create ticket`),
          data,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error connecting to CXPulse API',
      };
    }
  }

  public async getCXPulseOpenTicketsByPhone(
    customerPhone: string
  ): Promise<{ success: boolean; data?: CXPulseTicketSummary[]; error?: string }> {
    const digits = customerPhone.replace(/\D/g, '');
    if (digits.length < 7) {
      return {
        success: false,
        error: 'Phone number must contain at least 7 digits.',
      };
    }

    const endpoint = `${this.getCXPulseBaseUrl()}/tickets?customerPhone=${encodeURIComponent(customerPhone.trim())}`;

    try {
      const res = await fetch(endpoint, {
        method: 'GET',
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        return {
          success: false,
          error: this.extractCXPulseError(data, `HTTP ${res.status}: Failed to fetch open tickets`),
        };
      }

      return {
        success: true,
        data: Array.isArray(data) ? data : [],
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error fetching open tickets',
      };
    }
  }

  public async getCXPulseTicketStatus(
    ticketId: string
  ): Promise<{ success: boolean; data?: CXPulseTicketSummary; error?: string }> {
    const endpoint = `${this.getCXPulseBaseUrl()}/tickets/${encodeURIComponent(ticketId.trim())}`;

    try {
      const res = await fetch(endpoint, {
        method: 'GET',
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        return {
          success: false,
          error: this.extractCXPulseError(data, `HTTP ${res.status}: Failed to fetch ticket`),
          data,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error fetching ticket status',
      };
    }
  }

  public async getCXPulseTicketDetails(
    ticketNumber: string
  ): Promise<{ success: boolean; data?: CXPulseTicketDetails; error?: string }> {
    const endpoint = `${this.getCXPulseBaseUrl()}/tickets/${encodeURIComponent(ticketNumber.trim())}/details`;

    try {
      const res = await fetch(endpoint, {
        method: 'GET',
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        return {
          success: false,
          error: this.extractCXPulseError(data, `HTTP ${res.status}: Failed to fetch ticket details`),
          data,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error fetching ticket details',
      };
    }
  }

  /**
   * FunnelFlow Lead Integration APIs (key injected server-side by /api/funnelflow-proxy)
   */
  private getFunnelFlowBaseUrl(): string {
    return '/funnelflow-api/api/integrations/leads';
  }

  public async createFunnelFlowLead(
    payload: FunnelFlowCreateLeadPayload
  ): Promise<{ success: boolean; data?: FunnelFlowCreateLeadResponse; statusCode?: number; error?: string }> {
    const baseUrl = this.getFunnelFlowBaseUrl();

    const body: Record<string, any> = {
      referenceId: payload.referenceId.trim().slice(0, 128),
      company: (payload.company || 'BRAC').trim(),
    };

    const department = payload.department?.trim();
    if (department) body.department = department;
    const firstName = payload.firstName?.trim();
    if (firstName) body.firstName = firstName;
    const lastName = payload.lastName?.trim();
    if (lastName) body.lastName = lastName;
    const email = payload.email?.trim();
    if (email) body.email = email;
    const phone = payload.phone?.trim();
    if (phone) body.phone = phone;
    const source = payload.source?.trim();
    if (source) body.source = source;
    const model = payload.model?.trim();
    if (model) body.model = model;
    if (payload.newUsed === 'NEW' || payload.newUsed === 'USED') body.newUsed = payload.newUsed;
    const branch = payload.branch?.trim();
    if (branch) body.branch = branch;
    const remarks = payload.remarks?.trim();
    if (remarks) body.remarks = remarks.slice(0, 2000);
    if (payload.dealValue !== undefined && !Number.isNaN(Number(payload.dealValue))) {
      body.dealValue = Number(payload.dealValue);
    }

    try {
      const res = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        return {
          success: false,
          statusCode: res.status,
          error: this.extractCXPulseError(data, `HTTP ${res.status}: Failed to create lead`),
          data,
        };
      }

      return {
        success: true,
        statusCode: res.status,
        data,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error connecting to FunnelFlow Lead API',
      };
    }
  }

  public async getFunnelFlowOpenLeadsByPhone(
    phone: string
  ): Promise<{ success: boolean; data?: FunnelFlowLead[]; error?: string }> {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9) {
      return {
        success: false,
        error: 'Phone number must contain at least 9 digits.',
      };
    }

    const endpoint = `${this.getFunnelFlowBaseUrl()}?phone=${encodeURIComponent(phone.trim())}`;
    try {
      const res = await fetch(endpoint, {
        method: 'GET',
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        return {
          success: false,
          error: this.extractCXPulseError(data, `HTTP ${res.status}: Failed to fetch open leads`),
        };
      }

      return {
        success: true,
        data: Array.isArray(data) ? data : [],
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error fetching open leads',
      };
    }
  }

  public async getFunnelFlowLeadById(
    leadId: string
  ): Promise<{ success: boolean; data?: FunnelFlowLead; error?: string }> {
    const trimmed = leadId.trim();
    if (!trimmed) {
      return { success: false, error: 'Lead ID is required.' };
    }

    const endpoint = `${this.getFunnelFlowBaseUrl()}/by-id/${encodeURIComponent(trimmed)}`;
    try {
      const res = await fetch(endpoint, {
        method: 'GET',
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        return {
          success: false,
          error: this.extractCXPulseError(data, `HTTP ${res.status}: Lead not found`),
          data,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error fetching lead details',
      };
    }
  }

  public async getFunnelFlowLeadByReferenceId(
    referenceId: string
  ): Promise<{ success: boolean; data?: FunnelFlowLead; error?: string }> {
    const trimmed = referenceId.trim();
    if (!trimmed) {
      return { success: false, error: 'Reference ID is required.' };
    }

    const endpoint = `${this.getFunnelFlowBaseUrl()}/${encodeURIComponent(trimmed)}`;
    try {
      const res = await fetch(endpoint, {
        method: 'GET',
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        return {
          success: false,
          error: this.extractCXPulseError(data, `HTTP ${res.status}: Lead not found`),
          data,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (err: any) {
      return {
        success: false,
        error: err.message || 'Network error fetching lead details',
      };
    }
  }
}

export const apiService = new BudgetApiService();
