import { pgSchema, serial, text, integer, boolean, timestamp, uuid, primaryKey, index, uniqueIndex, jsonb } from 'drizzle-orm/pg-core';

export const board = pgSchema('board');
export const roleEnum = board.enum('role', ['user', 'mod', 'admin']);

export const users = board.table('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  username: text('username').notNull(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull(),
  bio: text('bio').notNull().default(''),
  role: roleEnum('role').notNull().default('user'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('users_username_idx').on(t.username), uniqueIndex('users_email_idx').on(t.email)]);

export const categories = board.table('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  emoji: text('emoji').notNull().default('💬'),
  color: text('color').notNull().default('#6366f1'),
  position: integer('position').notNull().default(0),
});

export const threads = board.table('threads', {
  id: serial('id').primaryKey(),
  categoryId: integer('category_id').notNull().references(() => categories.id),
  authorId: uuid('author_id').notNull().references(() => users.id),
  title: text('title').notNull(),
  body: text('body').notNull(),
  pinned: boolean('pinned').notNull().default(false),
  locked: boolean('locked').notNull().default(false),
  views: integer('views').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  lastActivityAt: timestamp('last_activity_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('threads_cat_activity_idx').on(t.categoryId, t.lastActivityAt), index('threads_activity_idx').on(t.lastActivityAt)]);

export const posts = board.table('posts', {
  id: serial('id').primaryKey(),
  threadId: integer('thread_id').notNull().references(() => threads.id, { onDelete: 'cascade' }),
  authorId: uuid('author_id').notNull().references(() => users.id),
  parentId: integer('parent_id'),
  body: text('body').notNull(),
  deleted: boolean('deleted').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  editedAt: timestamp('edited_at', { withTimezone: true }),
}, (t) => [index('posts_thread_idx').on(t.threadId, t.createdAt)]);

export const threadLikes = board.table('thread_likes', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  threadId: integer('thread_id').notNull().references(() => threads.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.userId, t.threadId] })]);

export const postLikes = board.table('post_likes', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.userId, t.postId] })]);

// ───────── Booking module (sub-system of the site) ─────────
export const bookingStatus = board.enum('booking_status', ['pending', 'confirmed', 'completed', 'cancelled']);

export const packages = board.table('packages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  eventType: text('event_type').notNull(), // wedding | ordination | graduation | other
  price: integer('price').notNull(),
  description: text('description').notNull().default(''),
  active: boolean('active').notNull().default(true),
  // Admin-created packages (category "event"): the rate-card text lives here instead of in src/lib/pricing.ts.
  custom: boolean('custom').notNull().default(false),
  label: text('label').notNull().default(''),
  timeText: text('time_text').notNull().default(''),
  hoursText: text('hours_text').notNull().default(''),
  blurb: text('blurb').notNull().default(''),
  bullets: text('bullets').notNull().default(''), // one item per line
});

export const bookings = board.table('bookings', {
  id: text('id').primaryKey(), // SP-YYYYMMDD-XXXXXX
  userId: uuid('user_id').references(() => users.id),
  packageId: integer('package_id').notNull().references(() => packages.id),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerLineId: text('customer_line_id'),
  eventType: text('event_type').notNull(),
  eventDate: text('event_date').notNull(), // YYYY-MM-DD
  totalPrice: integer('total_price').notNull(),
  paidAmount: integer('paid_amount').notNull().default(0), // deposit/payments received (confirmed slips + manual entries)
  hostName: text('host_name').notNull().default(''),       // เจ้าภาพ / ผู้ว่าจ้าง as printed on documents
  eventName: text('event_name').notNull().default(''),     // ชื่องาน / วาระ
  eventTime: text('event_time').notNull().default(''),     // วัน-เวลา free text
  venue: text('venue').notNull().default(''),              // สถานที่จัดงาน
  isTest: boolean('is_test').notNull().default(false), // admin-marked trial booking: excluded from stats, deletable
  quoteNo: text('quote_no'),                               // QT-YYYYMM-NNN, issued the first time the quotation is opened
  quoteDate: text('quote_date'),                           // YYYY-MM-DD it was issued
  depositAmount: integer('deposit_amount'),               // snapshot at booking time; null on old rows → computed from the current deposit %
  status: bookingStatus('status').notNull().default('pending'),
  details: text('details').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('bookings_date_idx').on(t.eventDate), index('bookings_user_idx').on(t.userId), uniqueIndex('bookings_quote_no_idx').on(t.quoteNo)]);

// ───────── Payments ─────────
// A customer-submitted transfer slip. Becomes money (bookings.paid_amount) only when an admin confirms it.
export const payments = board.table('payments', {
  id: serial('id').primaryKey(),
  bookingId: text('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),                         // deposit | balance
  method: text('method').notNull(),                     // bank | promptpay
  amount: integer('amount').notNull(),                  // what the customer says they paid
  slipKey: text('slip_key').notNull(),                  // private storage key (never served by /media)
  status: text('status').notNull().default('pending'),  // pending | confirmed | rejected
  note: text('note').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
}, (t) => [index('payments_booking_idx').on(t.bookingId), index('payments_status_idx').on(t.status, t.createdAt)]);

// ───────── Reviews ─────────
// One review per completed booking, written by the booking's owner; shown publicly only after admin approval.
export const reviews = board.table('reviews', {
  id: serial('id').primaryKey(),
  bookingId: text('booking_id').notNull().unique().references(() => bookings.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  rating: integer('rating').notNull(),                       // 1..5
  comment: text('comment').notNull(),
  status: text('status').notNull().default('pending'),       // approved | pending | hidden
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('reviews_status_idx').on(t.status, t.createdAt)]);

// Admin-editable site settings (travel fee, add-on prices). One JSON document per key; code defaults apply when a key is absent.
export const settings = board.table('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ───────── Gallery ─────────
// Albums group a member's photos (one upload batch / one event). Moderation + curation happen at album level.
export const albums = board.table('albums', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  category: text('category').notNull(),
  status: text('status').notNull().default('pending'), // approved | pending | hidden
  featured: boolean('featured').notNull().default(false), // curated "ผลงานคัดสรร"
  coverImageId: integer('cover_image_id'),                 // null → first approved photo
  albumUrl: text('album_url'),                             // Google Photos source (fallback link)
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('albums_user_idx').on(t.userId), index('albums_cat_idx').on(t.category, t.createdAt)]);

export const images = board.table('images', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  category: text('category').notNull(), // wedding | prewedding | ordination | graduation | portrait | other
  caption: text('caption').notNull().default(''),
  key: text('key').notNull(),        // storage key of the full-size WebP
  thumbKey: text('thumb_key').notNull(),
  width: integer('width').notNull(),
  height: integer('height').notNull(),
  bytes: integer('bytes').notNull(),
  organizerId: integer('organizer_id').references(() => organizers.id, { onDelete: 'set null' }), // set when uploaded to an organizer portfolio
  externalUrl: text('external_url'), // Google Photos base URL (hotlinked, no file stored; key/thumbKey are '' then)
  albumUrl: text('album_url'),       // the shared album it came from (fallback link)
  heroPinned: boolean('hero_pinned').notNull().default(false), // admin-chosen homepage cover photo
  albumId: integer('album_id').references(() => albums.id, { onDelete: 'set null' }),
  status: text('status').notNull().default('approved'),       // approved | pending | hidden — only 'approved' is public (existing rows stay approved)
  featured: boolean('featured').notNull().default(false),     // admin-curated "ผลงานคัดสรร"
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('images_external_uq').on(t.externalUrl), index('images_org_idx').on(t.organizerId), index('images_cat_idx').on(t.category, t.createdAt), index('images_user_idx').on(t.userId)]);

// Days the photographer is unavailable (holiday, other job…). Admin-managed.
export const bookingBlocks = board.table('booking_blocks', {
  date: text('date').primaryKey(), // YYYY-MM-DD
  reason: text('reason').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ───────── Organizers (wedding/event planners listing their work) ─────────
export const organizerStatus = board.enum('organizer_status', ['pending', 'approved', 'rejected']);

export const organizers = board.table('organizers', {
  id: serial('id').primaryKey(),
  ownerId: uuid('owner_id').notNull().references(() => users.id),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
  bio: text('bio').notNull().default(''),
  province: text('province').notNull().default(''),
  eventTypes: text('event_types').array().notNull().default([]),
  priceMin: integer('price_min'),
  priceMax: integer('price_max'),
  lineUrl: text('line_url').notNull().default(''),
  phone: text('phone').notNull().default(''),
  facebookUrl: text('facebook_url').notNull().default(''),
  instagramUrl: text('instagram_url').notNull().default(''),
  status: organizerStatus('status').notNull().default('pending'),
  rejectReason: text('reject_reason').notNull().default(''),
  featured: boolean('featured').notNull().default(false),
  rightsConfirmedAt: timestamp('rights_confirmed_at', { withTimezone: true }).notNull(), // owner confirmed they may publish the photos (copyright / consent)
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('organizers_slug_idx').on(t.slug), uniqueIndex('organizers_owner_idx').on(t.ownerId), index('organizers_status_idx').on(t.status)]);

// ───────── In-app notifications ─────────
export const notifications = board.table('notifications', {
  id: serial('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  message: text('message').notNull(),
  href: text('href').notNull().default('/'),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('notifications_user_idx').on(t.userId, t.readAt, t.createdAt)]);

// ───────── Image takedown reports ─────────
export const reportStatus = board.enum('report_status', ['open', 'removed', 'dismissed']);
export const imageReports = board.table('image_reports', {
  id: serial('id').primaryKey(),
  imageId: integer('image_id').references(() => images.id, { onDelete: 'set null' }), // kept after the image is removed
  imageThumbKey: text('image_thumb_key').notNull().default(''), // snapshot so admin can still see what was reported
  reporterUserId: uuid('reporter_user_id').references(() => users.id, { onDelete: 'set null' }),
  reason: text('reason').notNull(),
  detail: text('detail').notNull().default(''),
  contact: text('contact').notNull().default(''),
  status: reportStatus('status').notNull().default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
}, (t) => [index('reports_status_idx').on(t.status, t.createdAt)]);

// ───────── Wedding planner (synced per account) ─────────
export const weddingPlans = board.table('wedding_plans', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  data: jsonb('data').notNull(),            // validated/sanitised Plan (see lib/wedding.ts)
  version: integer('version').notNull().default(1), // optimistic concurrency: bumped on every save
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ───────── Online wedding invitations (shareable link + RSVP) ─────────
export const invitations = board.table('invitations', {
  id: serial('id').primaryKey(),
  ownerId: uuid('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  slug: text('slug').notNull().unique(),   // unguessable public id
  groom: text('groom').notNull(),
  bride: text('bride').notNull(),
  eventDate: text('event_date').notNull(), // YYYY-MM-DD
  eventTime: text('event_time').notNull().default(''),
  venue: text('venue').notNull(),
  mapUrl: text('map_url').notNull().default(''),
  message: text('message').notNull().default(''),
  theme: text('theme').notNull().default('rose'),
  rsvpOpen: boolean('rsvp_open').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('invitations_owner_idx').on(t.ownerId)]);

export const invitationRsvps = board.table('invitation_rsvps', {
  id: serial('id').primaryKey(),
  invitationId: integer('invitation_id').notNull().references(() => invitations.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  attending: boolean('attending').notNull(),
  guests: integer('guests').notNull().default(1),
  note: text('note').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('rsvps_inv_idx').on(t.invitationId)]);
