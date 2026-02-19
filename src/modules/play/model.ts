// Play Model - Simplified validation schemas to avoid type recursion
import { t } from "elysia";

// Define basic object types once
const PlayArea = t.Object({
  id: t.String(),
  area_type: t.String(),
  capacity: t.Number(),
  is_active: t.Boolean(),
  created_at: t.String(),
  updated_at: t.String(),
});

const PlayAreaCapacity = t.Object({
  id: t.String(),
  area_type: t.String(),
  capacity: t.Number(),
  current_occupancy: t.Number(),
  available_spots: t.Number(),
  is_active: t.Boolean(),
});

const PlayPackage = t.Object({
  id: t.String(),
  name: t.String(),
  description: t.Nullable(t.String()),
  price: t.Number(),
  duration_minutes: t.Number(),
  credit_conversion_amount: t.Number(),
  is_active: t.Boolean(),
  created_at: t.String(),
  updated_at: t.String(),
});

const PlayAreaQrCode = t.Object({
  id: t.String(),
  code: t.String(),
  play_area_id: t.String(),
  status: t.Boolean(),
  created_at: t.String(),
  updated_at: t.String(),
});

const PlaySessionKid = t.Object({
  id: t.String(),
  name: t.String(),
  age: t.Number(),
});

const PlaySession = t.Object({
  id: t.String(),
  tracker_id: t.String(),
  customer_id: t.String(),
  customer_name: t.String(),
  customer_phone: t.String(),
  kids: t.Array(PlaySessionKid),
  package_id: t.String(),
  package_name: t.String(),
  area_id: t.Nullable(t.String()),
  area_type: t.Nullable(t.String()),
  start_time: t.String(),
  end_time: t.Nullable(t.String()),
  status: t.Union([
    t.Literal("active"),
    t.Literal("completed"),
    t.Literal("cancelled"),
  ]),
  total_amount: t.Number(),
  overtime_fee: t.Number(),
  credit_added: t.Number(),
  notes: t.Nullable(t.String()),
  check_in_employee_id: t.String(),
  check_in_employee_name: t.String(),
  check_out_employee_id: t.Nullable(t.String()),
  check_out_employee_name: t.Nullable(t.String()),
  created_at: t.String(),
  updated_at: t.String(),
});

export const PlayModel = {
  // Request models
  checkInBody: t.Object({
    customer_phone: t.String({ minLength: 9, maxLength: 15 }),
    kid_ids: t.Array(t.String(), { minItems: 1 }),
    package_id: t.String(),
    area_id: t.Optional(t.String()),
  }),

  checkOutBody: t.Object({
    session_id: t.String({ minLength: 1 }),
  }),

  createPackageBody: t.Object({
    name: t.String({ minLength: 2 }),
    description: t.Optional(t.String()),
    price: t.Number({ minimum: 0 }),
    duration_minutes: t.Optional(t.Number({ minimum: 0 })),
    credit_conversion_amount: t.Number({ minimum: 0 }),
    area_type: t.Optional(t.String()),
  }),

  createQrCodeBody: t.Object({
    code: t.String({ minLength: 1 }),
    play_area_id: t.String(),
    duration_minutes: t.Optional(t.Number()),
  }),

  checkInQRBody: t.Object({
    qr_code: t.String({ minLength: 1 }),
    customer_name: t.Optional(t.String()),
    customer_phone: t.Optional(t.String()),
    duration_minutes: t.Optional(t.Number()),
    checkin_time: t.Optional(t.String()),
  }),

  updatePackageBody: t.Object({
    name: t.Optional(t.String({ minLength: 2 })),
    description: t.Optional(t.String()),
    price: t.Optional(t.Number({ minimum: 0 })),
    duration_minutes: t.Optional(t.Number({ minimum: 0 })),
    credit_conversion_amount: t.Optional(t.Number({ minimum: 0 })),
    is_active: t.Optional(t.Boolean()),
    area_type: t.Optional(t.String()),
  }),

  sessionParams: t.Object({
    id: t.String(),
  }),

  trackerParams: t.Object({
    tracker_id: t.String(),
  }),

  customerParams: t.Object({
    customer_id: t.String(),
  }),

  packageParams: t.Object({
    id: t.String(),
  }),

  // Response models - using predefined objects
  playArea: PlayArea,
  playAreasResponse: t.Object({
    success: t.Boolean(),
    areas: t.Array(PlayArea),
    count: t.Number(),
  }),

  playAreaCapacity: PlayAreaCapacity,

  playAreasCapacityResponse: t.Object({
    success: t.Boolean(),
    areas: t.Array(PlayAreaCapacity),
    count: t.Number(),
  }),

  playPackage: PlayPackage,

  playPackagesResponse: t.Object({
    success: t.Boolean(),
    packages: t.Array(PlayPackage),
    count: t.Number(),
  }),

  playSession: PlaySession,

  playSessionsResponse: t.Object({
    success: t.Boolean(),
    sessions: t.Array(PlaySession),
    count: t.Number(),
  }),

  playAreaQrCode: PlayAreaQrCode,

  playAreaQrCodesResponse: t.Object({
    success: t.Boolean(),
    qrCodes: t.Array(PlayAreaQrCode),
    count: t.Number(),
  }),

  // Error response model
  errorResponse: t.Object({
    success: t.Boolean(),
    error: t.String(),
    message: t.String(),
  }),
};

// Export TypeScript types from the models for use in services
export type CheckInBody = typeof PlayModel.checkInBody.static;
export type CheckOutBody = typeof PlayModel.checkOutBody.static;
export type CreatePackageBody = typeof PlayModel.createPackageBody.static;
export type CreateQrCodeBody = typeof PlayModel.createQrCodeBody.static;
export type UpdatePackageBody = typeof PlayModel.updatePackageBody.static;
export type SessionParams = typeof PlayModel.sessionParams.static;
export type TrackerParams = typeof PlayModel.trackerParams.static;
export type CustomerParams = typeof PlayModel.customerParams.static;
export type PackageParams = typeof PlayModel.packageParams.static;
export type PlayArea = typeof PlayModel.playArea.static;
export type PlayAreasResponse = typeof PlayModel.playAreasResponse.static;
export type PlayAreaCapacity = typeof PlayModel.playAreaCapacity.static;
export type PlayAreasCapacityResponse =
  typeof PlayModel.playAreasCapacityResponse.static;
export type PlayPackage = typeof PlayModel.playPackage.static;
export type PlayPackagesResponse = typeof PlayModel.playPackagesResponse.static;
export type PlaySession = typeof PlayModel.playSession.static;
export type PlaySessionsResponse = typeof PlayModel.playSessionsResponse.static;

export type PlayAreaQrCode = typeof PlayModel.playAreaQrCode.static;
export type PlayAreaQrCodesResponse =
  typeof PlayModel.playAreaQrCodesResponse.static;
