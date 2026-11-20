require('dotenv').config();
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const {
  User,
  Listing,
  Booking,
  Review,
  Conversation,
  Message,
  Notification,
  SupportTicket,
  Feedback,
  SubscriptionPlan,
  Subscription,
  CommunityPost,
  Referral,
  ActivityLog,
} = require('../models');

const {
  usersSeed,
  subscriptionPlansSeed,
  listingsSeed,
  communityPostsSeed,
} = require('./seedData');

/**
 * Connect to database: live MongoDB or fallback in-memory instance
 */
const establishConnection = async () => {
  const primaryUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/renteasy';

  try {
    const conn = await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 2500,
    });
    console.log(`✅ Connected to Live MongoDB: ${conn.connection.host}/${conn.connection.name}`);
    return { isInMemory: false, uri: primaryUri };
  } catch (err) {
    console.log(`ℹ️ Live MongoDB not reachable at ${primaryUri}. Launching in-memory MongoDB engine...`);
    const binDir = path.resolve(__dirname, '../../.mongodb_bin');
    if (!fs.existsSync(binDir)) {
      fs.mkdirSync(binDir, { recursive: true });
    }
    process.env.MONGOMS_DOWNLOAD_DIR = binDir;

    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create({
      instance: {
        launchTimeout: 60000,
      },
    });
    const memoryUri = mongod.getUri();
    await mongoose.connect(memoryUri);
    console.log(`✅ Connected to In-Memory MongoDB: ${memoryUri}`);
    return { isInMemory: true, mongod, uri: memoryUri };
  }
};

/**
 * Main Database Seeder
 */
const runSeed = async (options = {}) => {
  console.log('====================================================');
  console.log('   RENTEASY DATABASE SEED & VALIDATION PIPELINE    ');
  console.log('====================================================');

  const { isInMemory, mongod } = await establishConnection();

  try {
    // 1. Clean existing records
    console.log('\n🧹 Clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      Listing.deleteMany({}),
      Booking.deleteMany({}),
      Review.deleteMany({}),
      Conversation.deleteMany({}),
      Message.deleteMany({}),
      Notification.deleteMany({}),
      SupportTicket.deleteMany({}),
      Feedback.deleteMany({}),
      SubscriptionPlan.deleteMany({}),
      Subscription.deleteMany({}),
      CommunityPost.deleteMany({}),
      Referral.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
    console.log('✅ Collections cleaned.');

    // 2. Seed Users
    console.log('\n👥 Seeding Users (Student, Provider, Admin)...');
    const createdUsers = [];
    for (const userData of usersSeed) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
      console.log(`   + Created ${user.role.toUpperCase()}: ${user.name} (${user.email})`);
    }

    const studentUser = createdUsers.find((u) => u.role === 'student');
    const providerUser = createdUsers.find((u) => u.role === 'provider');
    const adminUser = createdUsers.find((u) => u.role === 'admin');

    // 3. Seed Subscription Plans
    console.log('\n💳 Seeding Provider Subscription Plans...');
    const createdPlans = await SubscriptionPlan.insertMany(subscriptionPlansSeed);
    createdPlans.forEach((p) => {
      console.log(`   + Plan: ${p.name} (₹${p.price}/mo) [Max listings: ${p.maxListings}]`);
    });

    const premiumPlan = createdPlans.find((p) => p.tier === 'premium');

    // Assign active subscription to Provider
    const providerSubscription = await Subscription.create({
      provider: providerUser._id,
      plan: premiumPlan._id,
      tier: 'premium',
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      status: 'active',
      amountPaid: 999,
      paymentId: 'pay_test_seed_premium_001',
    });
    console.log(`   + Assigned active Premium Subscription to ${providerUser.name}`);

    // 4. Seed 30 Listings
    console.log('\n🏘️ Seeding 30 Realistic Listings in Alandi & Pune...');
    const listingsToInsert = listingsSeed.map((item, index) => {
      return {
        ...item,
        provider: providerUser._id,
        verifiedBy: item.verificationStatus === 'verified' ? adminUser._id : undefined,
        verifiedAt: item.verificationStatus === 'verified' ? new Date() : undefined,
      };
    });

    const createdListings = [];
    for (const listingData of listingsToInsert) {
      const listing = new Listing(listingData);
      await listing.save();
      createdListings.push(listing);
    }
    console.log(`✅ Successfully seeded ${createdListings.length} listings across 8 categories.`);

    // 5. Seed Sample Bookings
    console.log('\n📅 Seeding Verified Bookings...');
    const targetListing = createdListings[0]; // Sai Krupa Boys PG
    const messListing = createdListings.find((l) => l.category === 'mess');
    const shuttleListing = createdListings.find((l) => l.category === 'transport');

    const completedBooking = await Booking.create({
      student: studentUser._id,
      listing: targetListing._id,
      provider: providerUser._id,
      checkInDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
      duration: 1,
      tokenAmount: 1000,
      commissionAmount: 35,
      status: 'completed',
      paymentId: 'pay_test_token_9011',
      paymentDetails: {
        razorpayOrderId: 'order_test_8812',
        razorpayPaymentId: 'pay_test_token_9011',
        paymentStatus: 'captured',
        paidAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
      },
    });

    const activeBooking = await Booking.create({
      student: studentUser._id,
      listing: messListing._id,
      provider: providerUser._id,
      checkInDate: new Date(),
      duration: 1,
      tokenAmount: 500,
      commissionAmount: 25,
      status: 'paid',
      paymentId: 'pay_test_token_9012',
      paymentDetails: {
        razorpayOrderId: 'order_test_8813',
        razorpayPaymentId: 'pay_test_token_9012',
        paymentStatus: 'captured',
        paidAt: new Date(),
      },
    });
    console.log(`   + Created Completed Booking (#${completedBooking.bookingCode}) for ${targetListing.title}`);
    console.log(`   + Created Paid Booking (#${activeBooking.bookingCode}) for ${messListing.title}`);

    // 6. Seed Genuine Stay-Verified Review
    console.log('\n⭐ Seeding Verified Reviews...');
    const verifiedReview = await Review.create({
      user: studentUser._id,
      listing: targetListing._id,
      booking: completedBooking._id,
      rating: 5,
      ratingBreakdown: { cleanliness: 5, food: 5, safety: 5, amenities: 5 },
      comment: 'Absolutely authentic photos! 5 minutes walking distance to MITAOE Gate 2. Hot water is 24/7 and Wi-Fi speed is 100 Mbps as advertised. Suresh sir is very supportive with newcomers.',
      photos: [
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
      ],
      ownerReply: {
        message: 'Thank you Rahul! Always happy to support our engineering students.',
        repliedAt: new Date(),
      },
    });
    console.log(`   + Verified Review posted for ${targetListing.title} with 5 stars.`);

    // 7. Seed Community Posts
    console.log('\n💬 Seeding Student Community Posts...');
    for (const post of communityPostsSeed) {
      await CommunityPost.create({
        ...post,
        author: studentUser._id,
        likes: [studentUser._id],
        likeCount: post.likesCount || 1,
      });
    }
    console.log(`✅ Seeded ${communityPostsSeed.length} community discussions.`);

    // 8. Seed Activity Log (for recommendations & recently viewed)
    console.log('\n📊 Seeding Activity Logs for Recommendations...');
    await ActivityLog.create({
      user: studentUser._id,
      action: 'view_listing',
      listing: targetListing._id,
      metadata: { category: 'pg', budget: 6500 },
    });
    await ActivityLog.create({
      user: studentUser._id,
      action: 'search',
      metadata: { query: 'Near MITAOE', category: 'pg', maxBudget: 8000 },
    });

    // 9. Save JSON Snapshot for offline / tests
    const snapshot = {
      timestamp: new Date().toISOString(),
      counts: {
        users: createdUsers.length,
        subscriptionPlans: createdPlans.length,
        listings: createdListings.length,
        bookings: 2,
        reviews: 1,
        communityPosts: communityPostsSeed.length,
      },
      users: createdUsers.map((u) => ({ id: u._id, name: u.name, email: u.email, role: u.role })),
      listings: createdListings.map((l) => ({
        id: l._id,
        title: l.title,
        category: l.category,
        price: l.price,
        area: l.area,
        coordinates: l.location.coordinates,
        distanceFromCollege: l.distanceFromCollege,
      })),
    };

    const snapshotPath = path.join(__dirname, 'seed_data.json');
    fs.writeFileSync(snapshotPath, JSON.stringify(snapshot, null, 2));
    console.log(`\n💾 Saved seed data snapshot to: ${snapshotPath}`);

    console.log('\n====================================================');
    console.log('       SEEDING PIPELINE COMPLETED SUCCESSFULLY!     ');
    console.log('====================================================');

    return { success: true, counts: snapshot.counts, mongod, isInMemory };
  } catch (error) {
    console.error('❌ Seeding pipeline error:', error);
    throw error;
  } finally {
    if (!options.keepConnectionAlive) {
      if (isInMemory && mongod) {
        await mongoose.disconnect();
        await mongod.stop();
        console.log('🛑 In-memory MongoDB stopped.');
      } else {
        await mongoose.disconnect();
        console.log('🔌 Database connection closed.');
      }
    }
  }
};

// Execute if run directly
if (require.main === module) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = runSeed;
