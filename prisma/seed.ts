import { PrismaClient, EventType, BookingStatus, PaymentMethod, PaymentKind, PaymentStatus, BookingType, ChatThreadType, ChatMessageType, SubAdminMessageType, NotificationType } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { VENUE_SEED } from '../lib/venue-seed'

const prisma = new PrismaClient()

// Fixed demo timestamps (Asia/Manila, ISO 8601)
const DEMO_BASE = '2027-01-15T10:00:00+08:00'
const demoISO = (daysOffset: number) => new Date(new Date(DEMO_BASE).getTime() + daysOffset * 86400000).toISOString()
const manilaDate = (daysOffset: number) => new Date(new Date(DEMO_BASE).getTime() + daysOffset * 86400000).toISOString().split('T')[0]

async function upsertUser(where: { email: string }, data: any) {
  return prisma.user.upsert({ where, create: data, update: {} })
}

async function upsertPackage(where: { id: string }, data: any) {
  return prisma.eventPackage.upsert({ where, create: data, update: {} })
}

async function upsertAddOn(where: { id: string }, data: any) {
  return prisma.addOn.upsert({ where, create: data, update: {} })
}

async function upsertSetting(key: string, value: string) {
  return prisma.setting.upsert({ where: { key }, create: { key, value }, update: {} })
}

async function main() {
  console.log('🌱 Seeding deterministic demo data (non-destructive)...')

  // ---- Core accounts (preserve passwords and settings) ----
  const ownerPassword = process.env.OWNER_TEMP_PASSWORD
  const clientPassword = process.env.CLIENT_TEMP_PASSWORD
  const subAdminPassword = process.env.SUB_ADMIN_TEMP_PASSWORD
  if (!ownerPassword || !clientPassword || !subAdminPassword) {
    throw new Error('OWNER_TEMP_PASSWORD, CLIENT_TEMP_PASSWORD, and SUB_ADMIN_TEMP_PASSWORD are required. Use the temporary placeholders from .env.example.')
  }
  const ownerHash = await bcrypt.hash(ownerPassword, 10)
  const clientHash = await bcrypt.hash(clientPassword, 10)
  const subHash = await bcrypt.hash(subAdminPassword, 10)

  const owner = await upsertUser({ email: 'e.eventguru@gmail.com' }, {
    email: 'e.eventguru@gmail.com',
    phone: '0977 186 2707',
    passwordHash: ownerHash,
    role: 'MASTER_ADMIN',
    firstName: 'Edson',
    lastName: 'Azuelo',
    isActive: true,
    mustChangePassword: true,
  })
  console.log('✅ Owner:', owner.email)

  const subAdmin = await upsertUser({ email: 'demo-sub-admin@example.test' }, {
    email: 'demo-sub-admin@example.test',
    phone: '+63 900 000 0001',
    passwordHash: subHash,
    role: 'SUB_ADMIN',
    firstName: 'Demo',
    lastName: 'Coordinator',
    isActive: true,
    mustChangePassword: true,
  })
  console.log('✅ Sub-admin:', subAdmin.email)

  // ---- Settings (preserve existing, fill defaults) ----
  await upsertSetting('MAX_EVENTS_PER_DAY', '1')
  await upsertSetting('SHOW_PACKAGE_PRICES', 'false')
  await upsertSetting('SHOW_PACKAGE_FLYERS', 'false')
  await upsertSetting('DOWN_PAYMENT_PERCENTAGE', '30')
  await upsertSetting('CANCELLATION_FEE', '2000')
  await upsertSetting('AGREEMENT_VERSION', '2026-11-v1')
  console.log('✅ Settings upserted')

  // ---- Event Packages (fixed IDs, prices hidden by default) ----
  const pkgIds = {
    blooms: 'demo-pkg-blooms',
    sparkle: 'demo-pkg-sparkle',
    radiance: 'demo-pkg-radiance',
    brilliance: 'demo-pkg-brilliance',
  }

  const pkgs = [
    { id: pkgIds.blooms, name: 'Blooms', eventType: EventType.CIVIL, basePrice: null, baseGuestCount: 100, photoUrl: '/images/gallery/shoes-rings-invitation-white-roses.jpg', inclusions: JSON.stringify(['[PLACEHOLDER] Simple floral arrangement', '[PLACEHOLDER] Basic venue setup', '[PLACEHOLDER] Standard catering for 100 guests']), isPlaceholder: true },
    { id: pkgIds.sparkle, name: 'Sparkle', eventType: EventType.CHURCH, basePrice: null, baseGuestCount: 100, photoUrl: '/images/gallery/long-banquet-table-tall-florals-candelabra.jpg', inclusions: JSON.stringify(['[PLACEHOLDER] Church floral décor', '[PLACEHOLDER] Elegant staging', '[PLACEHOLDER] Catering for 100 guests', '[PLACEHOLDER] Photography service']), isPlaceholder: true },
    { id: pkgIds.radiance, name: 'Radiance', eventType: EventType.CHURCH, basePrice: null, baseGuestCount: 100, photoUrl: '/images/gallery/couple-on-floral-stage-light-beams.jpg', inclusions: JSON.stringify(['[PLACEHOLDER] Premium church floral design', '[PLACEHOLDER] Full staging and lighting', '[PLACEHOLDER] Catering for 100 guests', '[PLACEHOLDER] Professional photography & videography', '[PLACEHOLDER] Coordination team']), isPlaceholder: true },
    { id: pkgIds.brilliance, name: 'Brilliance', eventType: EventType.CHURCH, basePrice: null, baseGuestCount: 100, photoUrl: '/images/gallery/white-floral-arch-red-carpet-aisle.jpg', inclusions: JSON.stringify(['Church floral decors aisles, arch, bridal candles, flower offertory', 'Buffet/hotel 100 pax', 'Premium receptions with personalized backdrop, thematic couch, arch, red carpet, ceiling treatments, lighting, moving heads, smoke machine', 'Three-layer cake', '40 invitations', 'Royale dining for 18', 'Perfume bar 100 bottles', 'Bridal car, driver, flowers', 'Gown/suit entourage 14', 'Flowers 28 sets', 'Grooming 18 persons', 'Photo/video SDE, photogrid photoshoot, LED wall', 'Professional host/PA', 'Full planning coordination - 5 coordinators', 'Wedding doves', 'Photo booth unlimited 2h', 'Digital frame']), isPlaceholder: false },
  ]
  for (const p of pkgs) await upsertPackage({ id: p.id }, p)
  console.log('✅ 4 event packages upserted')

  // ---- Add-ons (fixed IDs) ----
  const addonIds = {
    floral: 'demo-addon-floral',
    photo: 'demo-addon-photo',
    mc: 'demo-addon-mc',
    sound: 'demo-addon-sound',
    lighting: 'demo-addon-lighting',
    video: 'demo-addon-video',
  }
  const addons = [
    { id: addonIds.floral, name: 'Floral Arrangement', price: null, unit: 'per event', isPlaceholder: true },
    { id: addonIds.photo, name: 'Professional Photographer', price: null, unit: 'per event', isPlaceholder: true },
    { id: addonIds.mc, name: 'Master of Ceremonies (MC)', price: null, unit: 'per event', isPlaceholder: true },
    { id: addonIds.sound, name: 'Sound System & DJ', price: null, unit: 'per event', isPlaceholder: true },
    { id: addonIds.lighting, name: 'Professional Lighting', price: null, unit: 'per event', isPlaceholder: true },
    { id: addonIds.video, name: 'Videography Service', price: null, unit: 'per event', isPlaceholder: true },
  ]
  for (const a of addons) await upsertAddOn({ id: a.id }, a)
  console.log('✅ 6 add-ons upserted')

  // ---- Clients (fixed IDs) ----
  const clientIds = {
    maria: 'demo-client-maria',
    john: 'demo-client-john',
    anne: 'demo-client-anne',
  }
  const clients = [
    { id: clientIds.maria, email: 'maria.demo@example.test', phone: '+63 912 345 6789', firstName: 'Maria', lastName: 'Santos' },
    { id: clientIds.john, email: 'john.demo@example.test', phone: '+63 912 345 6790', firstName: 'John', lastName: 'Reyes' },
    { id: clientIds.anne, email: 'anne.demo@example.test', phone: '+63 912 345 6791', firstName: 'Anne', lastName: 'Garcia' },
  ]
  for (const c of clients) {
    await upsertUser({ email: c.email }, { ...c, passwordHash: clientHash, role: 'CLIENT', isActive: true, mustChangePassword: false })
  }
  console.log('✅ 3 demo clients upserted')

  // ---- Bookings: six states covering all workflows ----
  // 1) APPROVED + down payment confirmed + add-on
  // 2) APPROVED + fully paid + completed
  // 3) PENDING (no agreed total)
  // 4) CANCELLED (was pending)
  // 5) CANCELLED_WITH_FEE (was approved)
  // 6) CUSTOM plan (no package)

  const bookingIds = {
    b1: 'demo-booking-1-approved',
    b2: 'demo-booking-2-completed',
    b3: 'demo-booking-3-pending',
    b4: 'demo-booking-4-cancelled-pending',
    b5: 'demo-booking-5-cancelled-approved',
    b6: 'demo-booking-6-custom',
  }

  const bookings = [
    // 1) Maria - Brilliance package, approved, 30% down paid, add-on, balance outstanding
    {
      id: bookingIds.b1,
      clientId: clientIds.maria,
      packageId: pkgIds.brilliance,
      type: BookingType.PACKAGE,
      eventType: 'CHURCH',
      eventDate: manilaDate(30),
      venue: 'St. Augustine Church, Bacolod',
      expectedGuestCount: 100,
      preferredTheme: 'Romantic Garden',
      budget: 320000,
      notes: 'Very important event, need extra coordination',
      status: BookingStatus.APPROVED,
      totalPrice: 305000,
      downPaymentAmount: 91500,
      amountPaid: 91500,
      remainingBalance: 213500,
      cancellationAgreed: true,
      statusTimeline: JSON.stringify({ requestSent: demoISO(-40), approved: demoISO(-30) }),
    },
    // 2) John - Radiance, approved, fully paid, completed
    {
      id: bookingIds.b2,
      clientId: clientIds.john,
      packageId: pkgIds.radiance,
      type: BookingType.PACKAGE,
      eventType: 'CHURCH',
      eventDate: manilaDate(-10),
      venue: 'San Sebastian Cathedral',
      expectedGuestCount: 80,
      preferredTheme: 'Elegant Classic',
      budget: 200000,
      notes: 'Small intimate ceremony',
      status: BookingStatus.COMPLETED,
      totalPrice: 180000,
      downPaymentAmount: 54000,
      amountPaid: 180000,
      remainingBalance: 0,
      cancellationAgreed: true,
      statusTimeline: JSON.stringify({ requestSent: demoISO(-60), approved: demoISO(-50), downPaymentConfirmed: demoISO(-45), completed: demoISO(-10) }),
    },
    // 3) Anne - Sparkle, pending, no agreed total yet
    {
      id: bookingIds.b3,
      clientId: clientIds.anne,
      packageId: pkgIds.sparkle,
      type: BookingType.PACKAGE,
      eventType: 'CHURCH',
      eventDate: manilaDate(14),
      venue: 'San Sebastian Cathedral',
      expectedGuestCount: 80,
      preferredTheme: 'Elegant Classic',
      budget: 200000,
      notes: 'Small intimate ceremony',
      status: BookingStatus.PENDING,
      totalPrice: null,
      downPaymentAmount: null,
      amountPaid: 0,
      remainingBalance: null,
      cancellationAgreed: true,
      statusTimeline: JSON.stringify({ requestSent: demoISO(-2) }),
    },
    // 4) Maria - Blooms, cancelled while pending (no fee)
    {
      id: bookingIds.b4,
      clientId: clientIds.maria,
      packageId: pkgIds.blooms,
      type: BookingType.PACKAGE,
      eventType: 'CIVIL',
      eventDate: manilaDate(45),
      venue: 'Municipal Hall Garden',
      expectedGuestCount: 60,
      preferredTheme: 'Simple & Sweet',
      budget: 110000,
      notes: 'Quick turnover - next month event!',
      status: BookingStatus.CANCELLED,
      totalPrice: null,
      downPaymentAmount: null,
      amountPaid: 0,
      remainingBalance: null,
      cancellationAgreed: true,
      cancellationFee: 0,
      cancellationWaived: false,
      statusTimeline: JSON.stringify({ requestSent: demoISO(-20), cancelled: demoISO(-15) }),
    },
    // 5) John - Radiance (another), approved then cancelled with fee
    {
      id: bookingIds.b5,
      clientId: clientIds.john,
      packageId: pkgIds.radiance,
      type: BookingType.PACKAGE,
      eventType: 'CHURCH',
      eventDate: manilaDate(60),
      venue: 'Another Church',
      expectedGuestCount: 100,
      preferredTheme: 'Modern Classic',
      budget: 250000,
      notes: 'Second event for John',
      status: BookingStatus.CANCELLED_WITH_FEE,
      totalPrice: 220000,
      downPaymentAmount: 66000,
      amountPaid: 66000,
      remainingBalance: 154000,
      cancellationAgreed: true,
      cancellationFee: 2000,
      cancellationWaived: false,
      statusTimeline: JSON.stringify({ requestSent: demoISO(-30), approved: demoISO(-20), cancelled: demoISO(-5) }),
    },
    // 6) Anne - Custom plan, approved, agreed total set by owner
    {
      id: bookingIds.b6,
      clientId: clientIds.anne,
      packageId: null,
      type: BookingType.CUSTOM,
      eventType: 'OTHER',
      eventDate: manilaDate(21),
      venue: 'Outdoor Garden Resort',
      expectedGuestCount: 120,
      preferredTheme: 'Rustic Boho',
      budget: 180000,
      notes: 'Custom floral arches, fairy lights, picnic-style seating',
      decorWishes: 'Arches at entrance, draped fabric, wildflowers, wooden signage, mason jar centerpieces',
      referencePhotos: JSON.stringify([]),
      status: BookingStatus.APPROVED,
      totalPrice: 165000,
      downPaymentAmount: 49500,
      amountPaid: 0,
      remainingBalance: 165000,
      cancellationAgreed: true,
      statusTimeline: JSON.stringify({ requestSent: demoISO(-10), approved: demoISO(-5) }),
    },
  ]

  for (const b of bookings) {
    await prisma.booking.upsert({ where: { id: b.id }, create: b, update: {} })
  }
  console.log('✅ 6 demo bookings upserted')

  // ---- Booking add-ons ----
  await prisma.bookingAddOn.upsert({
    where: { bookingId_addOnId: { bookingId: bookingIds.b1, addOnId: addonIds.photo } },
    create: { bookingId: bookingIds.b1, addOnId: addonIds.photo, quantity: 1 },
    update: {},
  })
  await prisma.bookingAddOn.upsert({
    where: { bookingId_addOnId: { bookingId: bookingIds.b6, addOnId: addonIds.sound } },
    create: { bookingId: bookingIds.b6, addOnId: addonIds.sound, quantity: 1 },
    update: {},
  })
  await prisma.bookingAddOn.upsert({
    where: { bookingId_addOnId: { bookingId: bookingIds.b6, addOnId: addonIds.lighting } },
    create: { bookingId: bookingIds.b6, addOnId: addonIds.lighting, quantity: 1 },
    update: {},
  })
  console.log('✅ Booking add-ons upserted')

  // ---- Payments ----
  const payments = [
    // b1: GCash down payment confirmed
    { id: 'demo-payment-1', bookingId: bookingIds.b1, amount: 91500, method: PaymentMethod.GCASH, referenceNumber: 'GC-DEMO-001', proofImageUrl: null, kind: PaymentKind.BOOKING, status: PaymentStatus.CONFIRMED, createdAt: new Date(demoISO(-28)) },
    // b2: Bank transfer down payment, then cash balance
    { id: 'demo-payment-2a', bookingId: bookingIds.b2, amount: 54000, method: PaymentMethod.BANK_TRANSFER, referenceNumber: 'BT-DEMO-002a', proofImageUrl: null, kind: PaymentKind.BOOKING, status: PaymentStatus.CONFIRMED, createdAt: new Date(demoISO(-48)) },
    { id: 'demo-payment-2b', bookingId: bookingIds.b2, amount: 126000, method: PaymentMethod.CASH_ON_VISIT, referenceNumber: 'CV-DEMO-002b', proofImageUrl: null, kind: PaymentKind.BOOKING, status: PaymentStatus.CONFIRMED, createdAt: new Date(demoISO(-12)) },
    // b5: Down payment confirmed, then cancellation fee pending
    { id: 'demo-payment-3', bookingId: bookingIds.b5, amount: 66000, method: PaymentMethod.GCASH, referenceNumber: 'GC-DEMO-003', proofImageUrl: null, kind: PaymentKind.BOOKING, status: PaymentStatus.CONFIRMED, createdAt: new Date(demoISO(-25)) },
    { id: 'demo-payment-4', bookingId: bookingIds.b5, amount: 2000, method: PaymentMethod.CASH_ON_VISIT, referenceNumber: 'CF-DEMO-004', proofImageUrl: null, kind: PaymentKind.CANCELLATION_FEE, status: PaymentStatus.PENDING_CONFIRMATION, createdAt: new Date(demoISO(-3)) },
  ]
  for (const p of payments) {
    await prisma.payment.upsert({ where: { id: p.id }, create: p, update: {} })
  }
  console.log('✅ Payments upserted')

  // ---- Receipts ----
  const receipts = [
    { id: 'demo-receipt-1', paymentId: 'demo-payment-1', bookingId: bookingIds.b1, receiptNumber: 'RCT-2027-001', amount: 91500, remainingBalance: 213500, issuedAt: new Date(demoISO(-27)), issuedBy: owner.id },
    { id: 'demo-receipt-2a', paymentId: 'demo-payment-2a', bookingId: bookingIds.b2, receiptNumber: 'RCT-2027-002', amount: 54000, remainingBalance: 126000, issuedAt: new Date(demoISO(-47)), issuedBy: owner.id },
    { id: 'demo-receipt-2b', paymentId: 'demo-payment-2b', bookingId: bookingIds.b2, receiptNumber: 'RCT-2027-003', amount: 126000, remainingBalance: 0, issuedAt: new Date(demoISO(-11)), issuedBy: owner.id },
    { id: 'demo-receipt-3', paymentId: 'demo-payment-3', bookingId: bookingIds.b5, receiptNumber: 'RCT-2027-004', amount: 66000, remainingBalance: 154000, issuedAt: new Date(demoISO(-24)), issuedBy: owner.id },
  ]
  for (const r of receipts) {
    await prisma.receipt.upsert({ where: { id: r.id }, create: r, update: {} })
  }
  console.log('✅ Receipts upserted')

  // ---- Chat threads & messages ----
  // b1: booking thread with details confirmed
  const t1 = await prisma.chatThread.upsert({
    where: { id: 'demo-thread-1' },
    create: { id: 'demo-thread-1', bookingId: bookingIds.b1, clientId: clientIds.maria, type: ChatThreadType.BOOKING, status: 'DETAILS_CONFIRMED' },
    update: {},
  })
  await prisma.chatMessage.upsert({
    where: { id: 'demo-msg-1' },
    create: { id: 'demo-msg-1', threadId: t1.id, senderId: owner.id, content: 'Hi Maria! I\'ve reviewed your Brilliance package request for Jan 15. The date is available. Let me know if you have any questions before we proceed.', messageType: ChatMessageType.TEXT },
    update: {},
  })
  await prisma.chatMessage.upsert({
    where: { id: 'demo-msg-2' },
    create: { id: 'demo-msg-2', threadId: t1.id, senderId: clientIds.maria, content: 'Thanks Mr. E! The date works perfectly. What details do you need from me?', messageType: ChatMessageType.TEXT },
    update: {},
  })
  await prisma.chatMessage.upsert({
    where: { id: 'demo-msg-3' },
    create: { id: 'demo-msg-3', threadId: t1.id, senderId: owner.id, content: 'Great. I\'ll set the agreed total at ₱305,000 (30% down = ₱91,500). Please confirm the details and send the down payment when ready.', messageType: ChatMessageType.DETAILS_CONFIRMED },
    update: {},
  })

  // b3: pending booking, open thread
  const t2 = await prisma.chatThread.upsert({
    where: { id: 'demo-thread-2' },
    create: { id: 'demo-thread-2', bookingId: bookingIds.b3, clientId: clientIds.anne, type: ChatThreadType.BOOKING, status: 'OPEN' },
    update: {},
  })
  await prisma.chatMessage.upsert({
    where: { id: 'demo-msg-4' },
    create: { id: 'demo-msg-4', threadId: t2.id, senderId: owner.id, content: 'Hi Anne! Your Sparkle package request for Jan 29 is received. I\'ll check the venue availability and get back to you with the agreed total.', messageType: ChatMessageType.TEXT },
    update: {},
  })

  // b6: custom plan thread with reference photos
  const t3 = await prisma.chatThread.upsert({
    where: { id: 'demo-thread-3' },
    create: { id: 'demo-thread-3', bookingId: bookingIds.b6, clientId: clientIds.anne, type: ChatThreadType.BOOKING, status: 'DETAILS_CONFIRMED' },
    update: {},
  })
  await prisma.chatMessage.upsert({
    where: { id: 'demo-msg-5' },
    create: { id: 'demo-msg-5', threadId: t3.id, senderId: clientIds.anne, content: 'For the rustic boho theme, I love wildflower arches and fairy lights. I can share reference photos here once we finalize the direction.', messageType: ChatMessageType.TEXT },
    update: {},
  })
  await prisma.chatMessage.upsert({
    where: { id: 'demo-msg-6' },
    create: { id: 'demo-msg-6', threadId: t3.id, senderId: owner.id, content: 'Beautiful references! I can work with this. Agreed total ₱165,000 (30% down = ₱49,500). Please confirm.', messageType: ChatMessageType.DETAILS_CONFIRMED },
    update: {},
  })

  // INQUIRY thread (no booking) for Anne
  await prisma.chatThread.upsert({
    where: { id: 'demo-thread-inquiry' },
    create: { id: 'demo-thread-inquiry', bookingId: null, clientId: clientIds.anne, type: ChatThreadType.INQUIRY, status: 'OPEN' },
    update: {},
  })
  await prisma.chatMessage.upsert({
    where: { id: 'demo-msg-inquiry-1' },
    create: { id: 'demo-msg-inquiry-1', threadId: 'demo-thread-inquiry', senderId: clientIds.anne, content: 'Hi Mr. E, I\'m planning a corporate event in March. Do you handle those?', messageType: ChatMessageType.TEXT },
    update: {},
  })
  await prisma.chatMessage.upsert({
    where: { id: 'demo-msg-inquiry-2' },
    create: { id: 'demo-msg-inquiry-2', threadId: 'demo-thread-inquiry', senderId: owner.id, content: 'Yes! I handle corporate events too. What date and approximate guest count?', messageType: ChatMessageType.TEXT },
    update: {},
  })
  console.log('✅ Chat threads and messages upserted')

  // ---- Ratings ----
  // b2: completed booking, public rating with owner reply
  await prisma.rating.upsert({
    where: { id: 'demo-rating-1' },
    create: { id: 'demo-rating-1', bookingId: bookingIds.b2, clientId: clientIds.john, score: 5, comment: 'Absolutely stunning! Mr. E and team made our wedding day perfect. Every detail was exactly as discussed.', adminReply: 'Thank you John and family! It was an honor to be part of your special day.', repliedBy: owner.id, repliedAt: new Date(demoISO(-9)), isPublic: true },
    update: {},
  })
  // b1: approved but not completed, private rating
  await prisma.rating.upsert({
    where: { id: 'demo-rating-2' },
    create: { id: 'demo-rating-2', bookingId: bookingIds.b1, clientId: clientIds.maria, score: 4, comment: 'Great communication so far. Looking forward to the big day!', isPublic: false },
    update: {},
  })
  console.log('✅ Ratings upserted')

  // ---- Notifications ----
  const notifications = [
    { id: 'demo-notif-1', userId: clientIds.maria, type: NotificationType.BOOKING_APPROVED, title: 'Booking Approved', message: 'Your Brilliance package for 2027-02-14 has been approved.', referenceId: bookingIds.b1, referenceType: 'booking', isRead: false },
    { id: 'demo-notif-2', userId: clientIds.maria, type: NotificationType.PAYMENT_CONFIRMED, title: 'Payment Confirmed', message: 'Your down payment of ₱91,500 has been confirmed.', referenceId: 'demo-payment-1', referenceType: 'payment', isRead: false },
    { id: 'demo-notif-3', userId: clientIds.john, type: NotificationType.SYSTEM, title: 'Event Completed', message: 'Your Radiance event has been marked completed.', referenceId: bookingIds.b2, referenceType: 'booking', isRead: true },
    { id: 'demo-notif-4', userId: clientIds.anne, type: NotificationType.BOOKING_REQUEST, title: 'Request Received', message: 'Your Sparkle package request for 2027-01-29 is pending review.', referenceId: bookingIds.b3, referenceType: 'booking', isRead: false },
    { id: 'demo-notif-5', userId: clientIds.anne, type: NotificationType.CHAT_MESSAGE, title: 'New Message', message: 'Mr. E replied to your custom plan inquiry.', referenceId: 'demo-thread-3', referenceType: 'chat', isRead: false },
  ]
  for (const n of notifications) {
    await prisma.notification.upsert({ where: { id: n.id }, create: n, update: {} })
  }
  console.log('✅ Notifications upserted')

  // ---- Sub-admin notifications ----
  await prisma.subAdminNotification.upsert({
    where: { id: 'demo-sub-notif-1' },
    create: { id: 'demo-sub-notif-1', senderId: owner.id, receiverId: subAdmin.id, type: SubAdminMessageType.UPCOMING_EVENT, title: 'Upcoming: Maria Santos - Brilliance', message: 'Event on 2027-02-14 at St. Augustine Church. Final coordination needed.', eventId: bookingIds.b1, emailSent: true, isRead: false },
    update: {},
  })
  await prisma.subAdminNotification.upsert({
    where: { id: 'demo-sub-notif-2' },
    create: { id: 'demo-sub-notif-2', senderId: owner.id, receiverId: subAdmin.id, type: SubAdminMessageType.REMINDER, title: 'Reminder: Anne Garcia - Custom Plan', message: 'Custom event on 2027-02-05. Check floral arches and lighting setup.', eventId: bookingIds.b6, emailSent: false, isRead: true },
    update: {},
  })
  console.log('✅ Sub-admin notifications upserted')

  // ---- Preparation tasks ----
  const prepTasks = [
    { id: 'demo-prep-1', bookingId: bookingIds.b1, task: 'Finalize floral arch design with client', assignedPerson: 'Edson Azuelo', dueDate: manilaDate(25), isDone: false },
    { id: 'demo-prep-2', bookingId: bookingIds.b1, task: 'Order specialty flowers (roses, hydrangeas)', assignedPerson: 'Demo Coordinator', dueDate: manilaDate(20), isDone: false },
    { id: 'demo-prep-3', bookingId: bookingIds.b1, task: 'Confirm lighting and sound rental', assignedPerson: 'Demo Coordinator', dueDate: manilaDate(15), isDone: false },
    { id: 'demo-prep-4', bookingId: bookingIds.b2, task: 'Venue walkthrough with coordinator', assignedPerson: 'Edson Azuelo', dueDate: manilaDate(-12), isDone: true },
    { id: 'demo-prep-5', bookingId: bookingIds.b6, task: 'Build rustic wooden arches', assignedPerson: 'Demo Coordinator', dueDate: manilaDate(14), isDone: false },
    { id: 'demo-prep-6', bookingId: bookingIds.b6, task: 'Install fairy lights and draped fabric', assignedPerson: 'Demo Coordinator', dueDate: manilaDate(3), isDone: false },
  ]
  for (const t of prepTasks) {
    await prisma.preparationTask.upsert({ where: { id: t.id }, create: t, update: {} })
  }
  console.log('✅ Preparation tasks upserted')

  // ---- Inventory ----
  const inventory = [
    { id: 'demo-inv-1', name: 'White Chiavari Chairs', quantityAvailable: 200, quantityReserved: 100 },
    { id: 'demo-inv-2', name: 'Gold Chiavari Chairs', quantityAvailable: 150, quantityReserved: 80 },
    { id: 'demo-inv-3', name: 'Round Tables (60")', quantityAvailable: 30, quantityReserved: 15 },
    { id: 'demo-inv-4', name: 'Rectangular Tables (8ft)', quantityAvailable: 20, quantityReserved: 10 },
    { id: 'demo-inv-5', name: 'White Linens (90x156)', quantityAvailable: 250, quantityReserved: 120 },
    { id: 'demo-inv-6', name: 'Gold Chair Sashes', quantityAvailable: 200, quantityReserved: 90 },
    { id: 'demo-inv-7', name: 'LED Uplights (RGB)', quantityAvailable: 40, quantityReserved: 20 },
    { id: 'demo-inv-8', name: 'Moving Head Lights', quantityAvailable: 12, quantityReserved: 6 },
    { id: 'demo-inv-9', name: 'Smoke Machine', quantityAvailable: 4, quantityReserved: 2 },
    { id: 'demo-inv-10', name: 'Photo Booth', quantityAvailable: 2, quantityReserved: 1 },
  ]
  for (const i of inventory) {
    await prisma.inventoryItem.upsert({ where: { id: i.id }, create: i, update: {} })
  }
  console.log('✅ Inventory items upserted')

  // ---- Booking expenses ----
  const expenses = [
    { id: 'demo-exp-1', bookingId: bookingIds.b1, description: 'Specialty flower order (roses, hydrangeas)', amount: 15000 },
    { id: 'demo-exp-2', bookingId: bookingIds.b1, description: 'Custom backdrop rental', amount: 8000 },
    { id: 'demo-exp-3', bookingId: bookingIds.b2, description: 'Fresh flower procurement', amount: 12000 },
    { id: 'demo-exp-4', bookingId: bookingIds.b2, description: 'Transport and setup crew meals', amount: 3500 },
    { id: 'demo-exp-5', bookingId: bookingIds.b6, description: 'Rustic arch lumber and paint', amount: 7500 },
    { id: 'demo-exp-6', bookingId: bookingIds.b6, description: 'Fairy light string sets (10x)', amount: 4500 },
  ]
  for (const e of expenses) {
    await prisma.bookingExpense.upsert({ where: { id: e.id }, create: e, update: {} })
  }
  console.log('✅ Booking expenses upserted')

  // ---- Blocked dates ----
  await prisma.blockedDate.upsert({
    where: { id: 'demo-blocked-1' },
    create: { id: 'demo-blocked-1', date: manilaDate(10), reason: 'Team training day' },
    update: {},
  })
  await prisma.blockedDate.upsert({
    where: { id: 'demo-blocked-2' },
    create: { id: 'demo-blocked-2', date: manilaDate(20), reason: 'Personal leave' },
    update: {},
  })
  console.log('✅ Blocked dates upserted')

  // ---- Cancellation agreements ----
  await prisma.cancellationAgreement.upsert({
    where: { id: 'demo-ca-1' },
    create: { id: 'demo-ca-1', bookingId: bookingIds.b1, clientId: clientIds.maria, version: '2026-11-v1', amount: 2000, agreedAt: new Date(demoISO(-35)) },
    update: {},
  })
  await prisma.cancellationAgreement.upsert({
    where: { id: 'demo-ca-2' },
    create: { id: 'demo-ca-2', bookingId: bookingIds.b2, clientId: clientIds.john, version: '2026-11-v1', amount: 2000, agreedAt: new Date(demoISO(-55)) },
    update: {},
  })
  await prisma.cancellationAgreement.upsert({
    where: { id: 'demo-ca-3' },
    create: { id: 'demo-ca-3', bookingId: bookingIds.b3, clientId: clientIds.anne, version: '2026-11-v1', amount: 2000, agreedAt: new Date(demoISO(-3)) },
    update: {},
  })
  await prisma.cancellationAgreement.upsert({
    where: { id: 'demo-ca-4' },
    create: { id: 'demo-ca-4', bookingId: bookingIds.b4, clientId: clientIds.maria, version: '2026-11-v1', amount: 0, agreedAt: new Date(demoISO(-18)) },
    update: {},
  })
  await prisma.cancellationAgreement.upsert({
    where: { id: 'demo-ca-5' },
    create: { id: 'demo-ca-5', bookingId: bookingIds.b5, clientId: clientIds.john, version: '2026-11-v1', amount: 2000, agreedAt: new Date(demoISO(-28)) },
    update: {},
  })
  await prisma.cancellationAgreement.upsert({
    where: { id: 'demo-ca-6' },
    create: { id: 'demo-ca-6', bookingId: bookingIds.b6, clientId: clientIds.anne, version: '2026-11-v1', amount: 2000, agreedAt: new Date(demoISO(-8)) },
    update: {},
  })
  console.log('✅ Cancellation agreements upserted')

  // ---- Venue list (owner must verify; idempotent, leaves custom entries alone) ----
  for (const venue of VENUE_SEED) {
    await prisma.venue.upsert({
      where: { name_type: { name: venue.name, type: venue.type } },
      update: { isActive: true },
      create: { name: venue.name, type: venue.type, isActive: true },
    })
  }
  console.log(`✅ ${VENUE_SEED.length} seed venues upserted (owner must verify)`)

  console.log('✨ Deterministic demo seed completed successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })