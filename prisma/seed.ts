import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { assertDemoSeedAllowed, resolveSeedAdminPassword } from "../src/lib/seed-guard";

const prisma = new PrismaClient();

function addDaysAtHour(daysOffset: number, hour: number, minute = 0): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  date.setHours(hour, minute, 0, 0);
  return date;
}

async function main() {
  assertDemoSeedAllowed();
  const adminPassword = resolveSeedAdminPassword();
  console.log("Seeding EWU MindCare database...");

  // Ensure default scheduling rules exist
  await prisma.schedulingRule.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      defaultDurationMinutes: 50,
      minAdvanceBookingHours: 2,
      cancellationCutoffHours: 4,
      maxActiveBookingsPerStudent: 3,
      allowAnonymousRequests: true,
      allowSameDayBooking: true,
      supportOfficeName: "EWU MindCare Counseling Center (Configurable)",
      supportOfficeLocation: "Campus Wellness Suite (Configure in Admin Settings)",
      supportContactEmail: "counseling-support@ewu-mindcare.example",
      supportHours: "Sunday - Thursday, 9:00 AM - 5:00 PM",
      emergencyNotice:
        "EWU MindCare provides university psychological counseling and guidance, not emergency crisis intervention or medical diagnosis. In an immediate emergency, please contact your local emergency services or campus security office directly.",
      emergencyContactLabel:
        "Verified Campus Security / Local Emergency Services (Configure in Admin Settings)",
    },
  });

  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
  const counselorPasswordHash = await bcrypt.hash("CounselorCare#2026", 10);
  const studentPasswordHash = await bcrypt.hash("StudentCare#2026", 10);

  // 1. Admin User
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@mindcare.ewu.edu.bd" },
    update: {},
    create: {
      email: "admin@mindcare.ewu.edu.bd",
      fullName: "Nadia Rahman",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      isActive: true,
    },
  });

  // 2. Counselors
  const counselorSeeds = [
    {
      email: "farhana.counselor@mindcare.ewu.edu.bd",
      fullName: "Dr. Farhana Rahman",
      title: "Senior Counseling Psychologist",
      specialization: "Academic Stress, Anxiety & Adjustment",
      bio: "Dr. Farhana Rahman supports undergraduate and graduate students navigating exam anxiety, academic transitions, perfectionism, and personal adjustment using evidence-based cognitive behavioral and mindfulness strategies.",
      qualifications: "PhD in Counseling Psychology, MSc in Clinical Psychology",
      languages: "English, Bangla",
      yearsExperience: 9,
      avatarUrl: "/avatars/counselor-farhana.svg",
      officeLocation: "Wellness Room 201",
    },
    {
      email: "tariqul.counselor@mindcare.ewu.edu.bd",
      fullName: "Md. Tariqul Islam",
      title: "Clinical & Youth Counselor",
      specialization: "Mood Support, Resilience & Life Transitions",
      bio: "Md. Tariqul Islam works collaboratively with university students experiencing persistent low mood, homesickness, grief, and identity transitions, emphasizing compassionate, structured goal-setting.",
      qualifications: "MPhil in Educational & Counseling Psychology",
      languages: "Bangla, English",
      yearsExperience: 6,
      avatarUrl: "/avatars/counselor-tariqul.svg",
      officeLocation: "Wellness Room 204",
    },
    {
      email: "nusrat.counselor@mindcare.ewu.edu.bd",
      fullName: "Nusrat Jahan Chowdhury",
      title: "Student Wellness Counselor",
      specialization: "Burnout, Interpersonal Relationships & Self-Confidence",
      bio: "Nusrat Jahan Chowdhury helps students manage interpersonal challenges, family expectations, study-life balance, and emotional burnout in a calm, confidential environment.",
      qualifications: "MS in Clinical & Counseling Psychology",
      languages: "English, Bangla",
      yearsExperience: 5,
      avatarUrl: "/avatars/counselor-nusrat.svg",
      officeLocation: "Wellness Room 206",
    },
  ];

  const counselors = [];
  for (const c of counselorSeeds) {
    const user = await prisma.user.upsert({
      where: { email: c.email },
      update: {},
      create: {
        email: c.email,
        fullName: c.fullName,
        passwordHash: counselorPasswordHash,
        role: "COUNSELOR",
        isActive: true,
        counselorProfile: {
          create: {
            title: c.title,
            specialization: c.specialization,
            bio: c.bio,
            qualifications: c.qualifications,
            languages: c.languages,
            yearsExperience: c.yearsExperience,
            avatarUrl: c.avatarUrl,
            officeLocation: c.officeLocation,
            isAcceptingNew: true,
          },
        },
      },
      include: { counselorProfile: true },
    });
    counselors.push(user);
  }

  // 3. Students
  const student1 = await prisma.user.upsert({
    where: { email: "ayesha.student@std.ewu.edu.bd" },
    update: {},
    create: {
      email: "ayesha.student@std.ewu.edu.bd",
      fullName: "Ayesha Siddiqua",
      passwordHash: studentPasswordHash,
      role: "STUDENT",
      isActive: true,
      studentProfile: {
        create: {
          studentIdNumber: "2022-1-60-042",
          department: "Computer Science & Engineering",
          semester: "Fall 2026 (Senior)",
          phone: "",
          preferredLanguage: "English",
          emailNotifications: true,
        },
      },
    },
    include: { studentProfile: true },
  });

  const student2 = await prisma.user.upsert({
    where: { email: "rafiul.student@std.ewu.edu.bd" },
    update: {},
    create: {
      email: "rafiul.student@std.ewu.edu.bd",
      fullName: "Rafiul Karim",
      passwordHash: studentPasswordHash,
      role: "STUDENT",
      isActive: true,
      studentProfile: {
        create: {
          studentIdNumber: "2023-2-10-118",
          department: "Business Administration",
          semester: "Fall 2026 (Junior)",
          phone: "",
          preferredLanguage: "Bangla",
          emailNotifications: true,
        },
      },
    },
    include: { studentProfile: true },
  });

  // 4. Create Availability Slots if none exist yet
  const existingSlots = await prisma.availabilitySlot.count();
  if (existingSlots === 0 && counselors[0].counselorProfile && counselors[1].counselorProfile && counselors[2].counselorProfile) {
    const c1 = counselors[0].counselorProfile.id;
    const c2 = counselors[1].counselorProfile.id;
    const c3 = counselors[2].counselorProfile.id;

    // Historical completed slots
    const pastSlot1 = await prisma.availabilitySlot.create({
      data: {
        counselorId: c1,
        startTime: addDaysAtHour(-6, 10, 0),
        endTime: addDaysAtHour(-6, 10, 50),
        mode: "IN_PERSON",
        isBooked: true,
        isActive: true,
      },
    });
    const pastSlot2 = await prisma.availabilitySlot.create({
      data: {
        counselorId: c2,
        startTime: addDaysAtHour(-3, 14, 0),
        endTime: addDaysAtHour(-3, 14, 50),
        mode: "ONLINE",
        isBooked: true,
        isActive: true,
      },
    });

    // Upcoming booked slots
    const upcomingConfirmedSlot = await prisma.availabilitySlot.create({
      data: {
        counselorId: c1,
        startTime: addDaysAtHour(2, 11, 0),
        endTime: addDaysAtHour(2, 11, 50),
        mode: "ONLINE",
        isBooked: true,
        isActive: true,
      },
    });

    const upcomingPendingSlot = await prisma.availabilitySlot.create({
      data: {
        counselorId: c3,
        startTime: addDaysAtHour(3, 15, 0),
        endTime: addDaysAtHour(3, 15, 50),
        mode: "IN_PERSON",
        isBooked: true,
        isActive: true,
      },
    });

    // Open future slots for booking
    const openSlotDefinitions = [
      { counselorId: c1, day: 1, hour: 10, mode: "EITHER" },
      { counselorId: c1, day: 1, hour: 14, mode: "ONLINE" },
      { counselorId: c1, day: 3, hour: 11, mode: "IN_PERSON" },
      { counselorId: c1, day: 5, hour: 15, mode: "EITHER" },
      { counselorId: c2, day: 1, hour: 11, mode: "ONLINE" },
      { counselorId: c2, day: 2, hour: 14, mode: "EITHER" },
      { counselorId: c2, day: 4, hour: 10, mode: "IN_PERSON" },
      { counselorId: c2, day: 6, hour: 16, mode: "ONLINE" },
      { counselorId: c3, day: 2, hour: 10, mode: "EITHER" },
      { counselorId: c3, day: 4, hour: 14, mode: "ONLINE" },
      { counselorId: c3, day: 5, hour: 11, mode: "IN_PERSON" },
      { counselorId: c3, day: 7, hour: 15, mode: "EITHER" },
    ];

    for (const def of openSlotDefinitions) {
      await prisma.availabilitySlot.create({
        data: {
          counselorId: def.counselorId,
          startTime: addDaysAtHour(def.day, def.hour, 0),
          endTime: addDaysAtHour(def.day, def.hour, 50),
          mode: def.mode,
          isBooked: false,
          isActive: true,
        },
      });
    }

    if (student1.studentProfile && student2.studentProfile) {
      // Completed appointment + Review
      const completedAppt = await prisma.appointment.create({
        data: {
          studentId: student1.studentProfile.id,
          counselorId: c1,
          slotId: pastSlot1.id,
          scheduledStart: pastSlot1.startTime,
          scheduledEnd: pastSlot1.endTime,
          mode: "IN_PERSON",
          status: "COMPLETED",
          reason: "Midterm exam stress management and sleep routine planning.",
          completedAt: pastSlot1.endTime,
        },
      });

      await prisma.review.create({
        data: {
          appointmentId: completedAppt.id,
          studentId: student1.studentProfile.id,
          counselorId: c1,
          rating: 5,
          comment:
            "Very calm and practical session. Helped me build a realistic study schedule without feeling overwhelmed.",
          isAnonymousDisplay: true,
        },
      });

      await prisma.appointment.create({
        data: {
          studentId: student2.studentProfile.id,
          counselorId: c2,
          slotId: pastSlot2.id,
          scheduledStart: pastSlot2.startTime,
          scheduledEnd: pastSlot2.endTime,
          mode: "ONLINE",
          status: "COMPLETED",
          reason: "Navigating semester workload and balancing family responsibilities.",
          completedAt: pastSlot2.endTime,
        },
      });

      // Confirmed upcoming appointment
      const confirmedAppt = await prisma.appointment.create({
        data: {
          studentId: student1.studentProfile.id,
          counselorId: c1,
          slotId: upcomingConfirmedSlot.id,
          scheduledStart: upcomingConfirmedSlot.startTime,
          scheduledEnd: upcomingConfirmedSlot.endTime,
          mode: "ONLINE",
          status: "CONFIRMED",
          reason: "Follow-up session on presentation anxiety and focus techniques.",
        },
      });

      // Pending appointment
      await prisma.appointment.create({
        data: {
          studentId: student2.studentProfile.id,
          counselorId: c3,
          slotId: upcomingPendingSlot.id,
          scheduledStart: upcomingPendingSlot.startTime,
          scheduledEnd: upcomingPendingSlot.endTime,
          mode: "IN_PERSON",
          status: "PENDING",
          reason: "Experiencing burnout halfway through the term and looking for coping tools.",
        },
      });

      // Messages on confirmed appointment
      await prisma.message.createMany({
        data: [
          {
            appointmentId: confirmedAppt.id,
            senderId: student1.id,
            senderRole: "STUDENT",
            body: "Hello Dr. Farhana, thank you for confirming Thursday's follow-up session. Should I bring my weekly reflection log?",
            isRead: true,
          },
          {
            appointmentId: confirmedAppt.id,
            senderId: counselors[0].id,
            senderRole: "COUNSELOR",
            body: "Hello Ayesha! Yes, please keep your reflection notes handy for our online session. Looking forward to speaking with you.",
            isRead: false,
          },
        ],
      });

      // Notifications
      await prisma.notification.createMany({
        data: [
          {
            userId: student1.id,
            title: "Appointment Confirmed",
            message: "Dr. Farhana Rahman confirmed your online counseling session.",
            type: "APPOINTMENT",
            link: "/student/appointments",
            isRead: false,
          },
          {
            userId: student1.id,
            title: "New Message from Counselor",
            message: "Dr. Farhana Rahman sent you a message regarding your upcoming session.",
            type: "MESSAGE",
            link: "/student/messages",
            isRead: false,
          },
          {
            userId: counselors[2].id,
            title: "New Appointment Request",
            message: "A student requested an in-person counseling slot.",
            type: "REQUEST",
            link: "/counselor/requests",
            isRead: false,
          },
        ],
      });

      await prisma.activityLog.createMany({
        data: [
          {
            actorId: adminUser.id,
            actorRole: "ADMIN",
            action: "SYSTEM_INITIALIZED",
            entityType: "SchedulingRule",
            entityId: "default",
            details: "Initialized EWU MindCare platform configuration and counseling directory.",
          },
          {
            actorId: counselors[0].id,
            actorRole: "COUNSELOR",
            action: "APPOINTMENT_CONFIRMED",
            entityType: "Appointment",
            entityId: confirmedAppt.id,
            details: "Confirmed upcoming student counseling appointment.",
          },
        ],
      });
    }
  }

  // 7. Seed Initial Dynamic Hero Slideshow Content
  const heroSlideCount = await prisma.heroSlide.count();
  if (heroSlideCount === 0) {
    console.log("Seeding initial dynamic hero slides...");
    await prisma.heroSlide.createMany({
      data: [
        {
          title: "Support for Your Student Well-Being",
          description:
            "Confidential, compassionate psychological counseling designed around university life and personal growth.",
          imageUrl: "/images/slides/student-wellbeing.jpg",
          altText: "East West University students collaborating and smiling on campus in a calm setting",
          buttonText: "Book an Appointment",
          buttonUrl: "/student/book",
          secondaryButtonText: "Explore Services",
          secondaryButtonUrl: "/services",
          displayOrder: 1,
          isActive: true,
        },
        {
          title: "Dedicated, Qualified Campus Counselors",
          description:
            "Connect one-on-one with professional mental health practitioners in a private, supportive environment.",
          imageUrl: "/images/slides/professional-counseling.jpg",
          altText: "Professional counselor in an empathetic, focused session in a private consultation room",
          buttonText: "Meet Our Counselors",
          buttonUrl: "/counselors",
          secondaryButtonText: "How It Works",
          secondaryButtonUrl: "#how-it-works",
          displayOrder: 2,
          isActive: true,
        },
        {
          title: "A Welcoming Campus Community",
          description:
            "Navigating academic stress, transitions, and personal challenges with genuine care and understanding.",
          imageUrl: "/images/slides/university-community.jpg",
          altText: "University students walking together on university campus grounds",
          buttonText: "Book an Appointment",
          buttonUrl: "/student/book",
          secondaryButtonText: "Anonymous Support",
          secondaryButtonUrl: "/student/anonymous",
          displayOrder: 3,
          isActive: true,
        },
        {
          title: "A Calm, Confidential Space for You",
          description:
            "Private in-person and secure online consultations adhering to strict university confidentiality standards.",
          imageUrl: "/images/slides/counseling-environment.jpg",
          altText: "Calm, welcoming consultation space with comfortable seating and natural daylight",
          buttonText: "Schedule a Session",
          buttonUrl: "/student/book",
          secondaryButtonText: "Review Privacy Model",
          secondaryButtonUrl: "/privacy",
          displayOrder: 4,
          isActive: true,
        },
      ],
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
