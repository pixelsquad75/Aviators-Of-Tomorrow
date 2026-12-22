import type {
  BreadcrumbList,
  Course,
  EducationalOccupationalProgram,
  FAQPage,
  Person,
  WithContext,
} from 'schema-dts'
import { SITE_CONFIG } from '@/lib/constants/site'
import type {
  AviationProgram,
  BreadcrumbItem,
  FacultyProfile,
  FaqEntry,
} from '@/types/aviation'

export function buildOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': ['EducationalOrganization', 'LocalBusiness'],
    '@id': `${SITE_CONFIG.url}/#organization`,
    name: SITE_CONFIG.name,
    legalName: SITE_CONFIG.legalName,
    url: SITE_CONFIG.url,
    description: SITE_CONFIG.tagline,
    telephone: SITE_CONFIG.phoneE164,
    email: SITE_CONFIG.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'D-406, Ramphal Chowk, Sector 7 Dwarka',
      addressLocality: 'New Delhi',
      addressRegion: 'Delhi',
      postalCode: '110077',
      addressCountry: 'IN',
    },
    sameAs: [
      SITE_CONFIG.socials.instagram,
      SITE_CONFIG.socials.facebook,
      SITE_CONFIG.socials.linkedin,
      SITE_CONFIG.url,
    ],
  }
}

export function buildCourseSchema(
  program: AviationProgram,
  instructor?: FacultyProfile
): WithContext<Course> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: program.title,
    description: program.directAnswer,
    url: `${SITE_CONFIG.url}${program.path}`,
    provider: {
      '@type': 'EducationalOrganization',
      name: SITE_CONFIG.name,
      sameAs: SITE_CONFIG.url,
      telephone: SITE_CONFIG.phoneE164,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'D-406, Ramphal Chowk, Sector 7 Dwarka',
        addressLocality: 'New Delhi',
        postalCode: '110077',
        addressCountry: 'IN',
      },
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: ['Online', 'Offline'],
      courseWorkload: 'PT4H',
      ...(instructor
        ? {
            instructor: {
              '@type': 'Person',
              name: instructor.name,
              jobTitle: instructor.role,
            },
          }
        : {}),
    },
    educationalCredentialAwarded: program.examTarget,
  }
}

export function buildEducationalProgramSchema(
  program: AviationProgram
): WithContext<EducationalOccupationalProgram> {
  const isFlagshipCpl = program.slug === 'dgca-cpl-ground-classes'

  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOccupationalProgram',
    name: program.title,
    description: program.directAnswer,
    url: `${SITE_CONFIG.url}${program.path}`,
    provider: {
      '@type': 'EducationalOrganization',
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
      telephone: SITE_CONFIG.phoneE164,
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'D-406, Ramphal Chowk, Sector 7 Dwarka',
        addressLocality: 'New Delhi',
        postalCode: '110077',
        addressCountry: 'IN',
      },
    },
    educationalCredentialAwarded: program.examTarget,
    occupationalCredentialAwarded: program.examTarget,
    occupationalCategory: 'Commercial Aircraft Pilots',
    educationalProgramMode: 'blended',
    maximumEnrollment: 10,
    programType:
      program.category === 'airline_cadet'
        ? 'Airline Cadet Pilot Preparation'
        : program.category === 'conversion'
          ? 'Foreign CPL Conversion Coaching'
          : 'DGCA Pilot Ground School',
    programPrerequisites: '10+2 with Physics & Mathematics (or NIOS On-Demand Exam)',
    financialAidEligible:
      'AOT Progressive Scholarship 2027-2028 (₹40,000-₹70,000 Class XII waiver)',
    ...(isFlagshipCpl
      ? {
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: SITE_CONFIG.scholarship.baseFeeInr,
            availability: 'https://schema.org/InStock',
            url: `${SITE_CONFIG.url}${program.path}`,
          },
        }
      : {}),
  }
}

export function buildFaqSchema(faqs: FaqEntry[]): WithContext<FAQPage> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

export function buildPersonSchema(instructor: FacultyProfile): WithContext<Person> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: instructor.name,
    jobTitle: instructor.role,
    description: `${instructor.credentials}. ${instructor.flightHours} flight hours.`,
    worksFor: {
      '@type': 'EducationalOrganization',
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
    },
  }
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]): WithContext<BreadcrumbList> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_CONFIG.url}${item.path}`,
    })),
  }
}

export function buildBlogPostingSchema(post: {
  title: string
  metaDescription: string
  path: string
  publishedAt: string
  authorName: string
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription,
    url: `${SITE_CONFIG.url}${post.path}`,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      '@type': 'Person',
      name: post.authorName,
    },
    publisher: {
      '@type': 'EducationalOrganization',
      '@id': `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
    },
  }
}

export function buildGuideArticleSchema(guide: {
  title: string
  metaDescription: string
  path: string
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.metaDescription,
    url: `${SITE_CONFIG.url}${guide.path}`,
    mainEntityOfPage: `${SITE_CONFIG.url}${guide.path}`,
    datePublished: '2026-12-01',
    dateModified: '2026-12-13',
    author: {
      '@type': 'Person',
      name: 'Captain & Ground Team',
      jobTitle: 'Chief Ground Instructors & Airline Commanders',
    },
    publisher: {
      '@type': 'EducationalOrganization',
      '@id': `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
    },
  }
}

export const VIDEO_CATALOG = {
  hero: {
    name: 'Capt. Siya — Welcome to Aviators Of Tomorrow | DGCA Ground School & Airline Pilot Foundation',
    description:
      'Capt. Siya welcomes aspiring pilots to Aviators Of Tomorrow, covering all 6 DGCA subjects, practical simulator cockpit training, Cadet Pilot preparation (ADAPT, COMPASS, Cut-E, CRM, GD & airline interviews), and focused 10-student micro batches.',
    contentPath: '/videos/aot-hero.mp4',
    thumbnailPath: '/videos/aot-hero-poster.webp',
    captionPath: '/videos/aot-hero.vtt',
    durationIso: 'PT1M38S',
    durationSeconds: 98,
    uploadDate: '2026-12-22T21:00:00+05:30',
    transcript:
      "Hello, I'm Captain Siya, and it's my pleasure to welcome you to Aviators Of Tomorrow. If you are dreaming of becoming an airline pilot, here's something you should know. Your journey doesn't begin in the cockpit. It begins with the right foundation, in a quality ground class. At AOT, we don't believe in simply preparing you to clear DGCA examinations. We believe in building strong aviation fundamentals that shape confident, knowledgeable, and responsible pilots. Our structured ground school program covers all six DGCA subjects. But learning here goes beyond classroom lectures. What you study, you practice in the simulator cockpit. That's how we connect theory with practical understanding. Right in the ground class, you also get exposure to cadet pilot programs, CRM and psychometry, GD, ADAPT, COMPASS, Cut-E, and airline interviews. We keep our batches strictly limited to a maximum of 10 students, because we believe you deserve individual attention. Our ambition isn't simply to make you a CPL holder. It's to prepare you to become an employable, airline-ready pilot. So dream big, prepare right, and never compromise on the foundation of your flying career. I'm Captain Siya, and on behalf of the entire team at Aviators Of Tomorrow, I welcome you aboard AOT. Where tomorrow's pilots begin their journey today. See you in the cockpit. All the best!",
    clips: [
      { name: 'Welcome & Why Ground School Foundation Matters', startOffset: 0, endOffset: 31 },
      { name: 'All 6 DGCA Subjects & Simulator Cockpit Practice', startOffset: 31, endOffset: 47 },
      { name: 'Cadet Pilot Prep: ADAPT, COMPASS, Cut-E & Interviews', startOffset: 47, endOffset: 60 },
      { name: '10-Student Micro Batches & Airline-Ready Training', startOffset: 60, endOffset: 98 },
    ],
  },
  simulator: {
    name: 'Aviators Of Tomorrow — DGCA CPL Ground School & Flight Simulator Orientation',
    description:
      'Inside Aviators Of Tomorrow 6-subject DGCA CPL Ground School covering Air Navigation, Meteorology, Air Regulations, Technical General/Specific, and hands-on cockpit simulator training.',
    contentPath: '/videos/aot-simulator.mp4',
    thumbnailPath: '/videos/aot-simulator-poster.webp',
    captionPath: '/videos/aot-simulator.vtt',
    durationIso: 'PT38S',
    durationSeconds: 38,
    uploadDate: '2026-12-01T10:00:00+05:30',
    transcript:
      'Pilot banne ka sapna hai, to shuruwat kijiye sahi knowledge aur professional training ke saath. Hamare DGCA CPL Ground School mein aap seekhenge aviation ke fundamentals aur DGCA exams ki structured preparation — Air Navigation, Meteorology, Air Regulations, Technical General aur Technical Specific. Iske saath milenge simulator training sessions, jahan aap cockpit familiarization, flight controls aur simulated flying procedures ka experience karenge. Join Aviators Of Tomorrow.',
    clips: [
      { name: 'DGCA CPL Ground School Fundamentals', startOffset: 0, endOffset: 15 },
      { name: 'All 6 Core Aviation Subjects', startOffset: 15, endOffset: 24 },
      { name: 'Cockpit Simulator Familiarization & Flight Controls', startOffset: 24, endOffset: 38 },
    ],
  },
} as const

export function buildVideoObjectSchema(
  key: keyof typeof VIDEO_CATALOG,
  pagePath: string
) {
  const v = VIDEO_CATALOG[key]
  const pageUrl = `${SITE_CONFIG.url}${pagePath}`
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: v.name,
    description: v.description,
    thumbnailUrl: [`${SITE_CONFIG.url}${v.thumbnailPath}`],
    uploadDate: v.uploadDate,
    duration: v.durationIso,
    contentUrl: `${SITE_CONFIG.url}${v.contentPath}`,
    embedUrl: pageUrl,
    inLanguage: 'hi-IN',
    transcript: v.transcript,
    caption: {
      '@type': 'MediaObject',
      contentUrl: `${SITE_CONFIG.url}${v.captionPath}`,
      encodingFormat: 'text/vtt',
    },
    hasPart: v.clips.map((clip) => ({
      '@type': 'Clip',
      name: clip.name,
      startOffset: clip.startOffset,
      endOffset: clip.endOffset,
      url: `${pageUrl}#t=${clip.startOffset}`,
    })),
    publisher: {
      '@type': 'EducationalOrganization',
      '@id': `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
    },
  }
}
