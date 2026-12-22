import { pgSchema, serial, text, integer, boolean, timestamp, uuid, primaryKey, index, uniqueIndex } from 'drizzle-orm/pg-core';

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
  status: bookingStatus('status').notNull().default('pending'),
  details: text('details').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('bookings_date_idx').on(t.eventDate), index('bookings_user_idx').on(t.userId)]);

// ───────── Gallery ─────────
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
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('images_cat_idx').on(t.category, t.createdAt), index('images_user_idx').on(t.userId)]);

// Days the photographer is unavailable (holiday, other job…). Admin-managed.
export const bookingBlocks = board.table('booking_blocks', {
  date: text('date').primaryKey(), // YYYY-MM-DD
  reason: text('reason').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
