/* Builds the law library from the official text saved from bdlaws.minlaw.gov.bd.
   Input:  data/source/acts/<act id>.json  (saved by scripts/fetch-bdlaws.js)
   Output: data/laws/<act id>.json  (the sections of one law) and data/laws/index.json (one record per law)
   Run:    node scripts/import-bdlaws.js
   Re-run it whenever a law is downloaded again, or after a team member marks sections as checked,
   so that the counts in the index are right. Team verification fields are kept. */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SOURCE = path.join(root, 'data/source/acts');
const OUT = path.join(root, 'data/laws');
const TOPICS = JSON.parse(fs.readFileSync(path.join(root, 'data/issue-types.json'), 'utf8'));

/* The laws to load, in the order they are listed in the app. Topics and core sections are set in data/issue-types.json.
   Every section is loaded unless `include` says otherwise.
   time_limits: a short summary of a limit that the section's own text states. A person must check each one (docs/review-queue.md).
   amended: sections changed by a later law whose new text is not on this law's page.
   Optional: unit: 'article' for a law divided into articles, such as the Constitution. */
const ACTS = {
  748: {
    code: 'prca-1991', act_name: 'Premises Rent Control Act', act_name_bn: 'বাড়ী ভাড়া নিয়ন্ত্রণ আইন', year: 1991,
    time_limits: {
      29: { en: 'Complaints about offences under sections 23, 25, 26 or 27 cannot be brought more than six months after the offence (section 29).', bn: 'ধারা ২৩, ২৫, ২৬ বা ২৭ এর অধীন অপরাধের অভিযোগ অপরাধ সংঘটনের ছয় মাস পর আনা যাবে না (ধারা ২৯)।' }
    }
  },
  1014: {
    code: 'crpa-2009', act_name: 'Consumer Rights Protection Act', act_name_bn: 'ভোক্তা-অধিকার সংরক্ষণ আইন', year: 2009,
    time_limits: {
      60: { en: 'A complaint must be made to the Director General or an authorised officer within 30 days of the cause of action (section 60).', bn: 'কারণ উদ্ভবের ৩০ দিনের মধ্যে মহাপরিচালক বা ক্ষমতাপ্রাপ্ত কর্মকর্তার কাছে অভিযোগ করতে হবে (ধারা ৬০)।' }
    }
  },
  952: {
    code: 'bla-2006', act_name: 'Bangladesh Labour Act', act_name_bn: 'বাংলাদেশ শ্রম আইন', year: 2006,
    amended: { // the 2026 Act replaced the First, Second and Third Schedules, and the page of the main Act shows no schedules
      sections: ['82', '83', '150', '151'], by: 'Bangladesh Labour (Amendment) Act, 2026', by_bn: 'বাংলাদেশ শ্রম (সংশোধন) আইন, ২০২৬', url: 'https://bdlaws.minlaw.gov.bd/act-details-1672.html'
    },
    time_limits: {
      30: { en: 'All final dues must be paid within thirty working days after the job ends (section 30).', bn: 'চাকুরী শেষ হওয়ার পর সর্বোচ্চ ত্রিশ কর্মদিবসের মধ্যে সকল পাওনা পরিশোধ করতে হবে (ধারা ৩০)।' },
      33: { en: 'A complaint about losing a job must be sent to the employer in writing within thirty days of learning of the cause. If the employer does not decide, or the worker disagrees, the complaint must go to the Labour Court within thirty days after that (section 33).', bn: 'চাকুরী হারানোর অভিযোগ কারণ জানার ত্রিশ দিনের মধ্যে লিখিতভাবে মালিকের কাছে পাঠাতে হবে। মালিক সিদ্ধান্ত না দিলে বা শ্রমিক সন্তুষ্ট না হলে এর পরের ত্রিশ দিনের মধ্যে শ্রম আদালতে অভিযোগ করতে হবে (ধারা ৩৩)।' },
      47: { en: 'If the employer was not told before the birth, notice must be given within seven days after it. Where payment depends on proof of the birth, the proof must be given within three months of the birth (section 47).', bn: 'প্রসবের আগে মালিককে জানানো না হলে প্রসবের সাত দিনের মধ্যে নোটিশ দিতে হবে। যে ক্ষেত্রে সুবিধা প্রসবের প্রমাণের উপর নির্ভর করে, সে ক্ষেত্রে প্রসবের তিন মাসের মধ্যে প্রমাণ দিতে হবে (ধারা ৪৭)।' },
      157: { en: 'Notice of a work accident must be given as soon as possible, and the claim must be made within two years of the accident or the death. The Labour Court can accept a late claim if there was a sufficient reason (section 157).', bn: 'দুর্ঘটনার নোটিশ যত শীঘ্র সম্ভব দিতে হবে এবং দুর্ঘটনা বা মৃত্যুর দুই বৎসরের মধ্যে দাবী তুলতে হবে। যথেষ্ট কারণ থাকলে শ্রম আদালত দেরিতে করা দাবীও বিবেচনা করতে পারে (ধারা ১৫৭)।' },
      123: { en: 'Wages must be paid within seven working days after the end of the wage period, and within thirty working days after the job ends (section 123).', bn: 'মজুরীকাল শেষ হওয়ার পর সাত কর্মদিবসের মধ্যে, এবং চাকুরী অবসানের পর ত্রিশ কর্মদিবসের মধ্যে মজুরী পরিশোধ করতে হবে (ধারা ১২৩)।' },
      132: { en: 'An application to the Labour Court for unpaid or deducted wages must be made within twelve months of the date the wages were due or deducted, unless the court accepts a reason for the delay (section 132).', bn: 'মজুরী প্রদেয় হওয়ার বা কর্তনের তারিখ থেকে বারো মাসের মধ্যে শ্রম আদালতে দরখাস্ত করতে হবে, যদি না আদালত দেরির কারণ গ্রহণ করে (ধারা ১৩২)।' }
    }
  },
  292: { // published in English only, so the Bangla name is the English title in Bangla letters
    code: 'rro-1959', act_name: 'Rent Receipt Ordinance', act_name_bn: 'রেন্ট রিসিট অর্ডিন্যান্স', year: 1959
  },
  1127: {
    code: 'fsa-2013', act_name: 'Food Safety Act', act_name_bn: 'নিরাপদ খাদ্য আইন', year: 2013,
    time_limits: {
      66: { en: 'A person who files a case in the Food Court must do so within 30 days of the cause of action (section 66).', bn: 'কেউ নিজে খাদ্য আদালতে মামলা করতে চাইলে কারণ উদ্ভবের ৩০ দিনের মধ্যে করতে হবে (ধারা ৬৬)।' }
    }
  },
  834: {
    code: 'lapa-2000', act_name: 'Legal Aid Services Act', act_name_bn: 'আইনগত সহায়তা প্রদান আইন', year: 2000,
    time_limits: {
      16: { en: 'If an application for legal aid is refused, an appeal to the Director General must be made within 60 days of the decision (section 16).', bn: 'আইনগত সহায়তার আবেদন অগ্রাহ্য হলে সিদ্ধান্তের ৬০ দিনের মধ্যে মহাপরিচালকের কাছে আপীল করতে হবে (ধারা ১৬)।' }
    }
  },
  1674: {
    code: 'lapaa-2026', act_name: 'Legal Aid Services (Amendment) Act', act_name_bn: 'আইনগত সহায়তা প্রদান (সংশোধন) আইন', year: 2026,
    include: n => ['1', '34'].includes(n) // where and when mediation is compulsory, and the schedule of disputes. The page of the main Act already has the rest.
  },
  20: {
    code: 'da-1869', act_name: 'Divorce Act', act_name_bn: 'বিবাহ বিচ্ছেদ আইন', year: 1869
  },
  25: {
    code: 'sma-1872', act_name: 'Special Marriage Act', act_name_bn: 'বিশেষ বিবাহ আইন', year: 1872
  },
  27: {
    code: 'cma-1872', act_name: 'Christian Marriage Act', act_name_bn: 'খ্রিস্টান বিবাহ আইন', year: 1872
  },
  64: {
    code: 'gwa-1890', act_name: 'Guardians and Wards Act', act_name_bn: 'অভিভাবক ও প্রতিপাল্য আইন', year: 1890
  },
  180: {
    code: 'dmma-1939', act_name: 'Dissolution of Muslim Marriages Act', act_name_bn: 'মুসলিম বিবাহ বিচ্ছেদ আইন', year: 1939
  },
  305: {
    code: 'mflo-1961', act_name: 'Muslim Family Laws Ordinance', act_name_bn: 'মুসলিম পারিবারিক আইন অধ্যাদেশ', year: 1961
  },
  476: {
    code: 'mmdra-1974', act_name: 'Muslim Marriages and Divorces (Registration) Act', act_name_bn: 'মুসলিম বিবাহ ও তালাক (নিবন্ধন) আইন', year: 1974,
    time_limits: {
      '5': { en: "If someone other than the Nikah Registrar performed the marriage, the bridegroom must report it to the Registrar within thirty days (section 5).", bn: "নিকাহ রেজিস্ট্রার ছাড়া অন্য কেউ বিয়ে পড়ালে বরকে ত্রিশ দিনের মধ্যে রেজিস্ট্রারকে জানাতে হবে (ধারা ৫)।" },
      '6': { en: "If the Nikah Registrar refuses to register a divorce, an appeal to the Registrar can be made within thirty days of the refusal (section 6).", bn: "নিকাহ রেজিস্ট্রার তালাক নিবন্ধন করতে অস্বীকার করলে ত্রিশ দিনের মধ্যে রেজিস্ট্রারের কাছে আপীল করা যায় (ধারা ৬)।" }
    }
  },
  835: {
    code: 'wcrpa-2000', act_name: 'Women and Children Repression Prevention Act', act_name_bn: 'নারী ও শিশু নির্যাতন দমন আইন', year: 2000
  },
  883: {
    code: 'aca-2002', act_name: 'Acid Offences Prevention Act', act_name_bn: 'এসিড অপরাধ দমন আইন', year: 2002
  },
  1063: {
    code: 'dva-2010', act_name: 'Domestic Violence (Prevention and Protection) Act', act_name_bn: 'পারিবারিক সহিংসতা (প্রতিরোধ ও সুরক্ষা) আইন', year: 2010
  },
  1105: {
    code: 'hmra-2012', act_name: 'Hindu Marriage Registration Act', act_name_bn: 'হিন্দু বিবাহ নিবন্ধন আইন', year: 2012
  },
  1119: {
    code: 'ca-2013', act_name: 'Children Act', act_name_bn: 'শিশু আইন', year: 2013
  },
  1132: {
    code: 'pma-2013', act_name: 'Parents\' Maintenance Act', act_name_bn: 'পিতা-মাতার ভরণ-পোষণ আইন', year: 2013
  },
  1207: {
    code: 'cmra-2017', act_name: 'Child Marriage Restraint Act', act_name_bn: 'বাল্যবিবাহ নিরোধ আইন', year: 2017,
    time_limits: {
      '18': { en: "A complaint about a child marriage offence must be made within two years of the offence (section 18).", bn: "বাল্যবিবাহের অপরাধের অভিযোগ অপরাধ সংঘটনের দুই বৎসরের মধ্যে করতে হবে (ধারা ১৮)।" }
    }
  },
  1256: {
    code: 'dpa-2018', act_name: 'Dowry Prohibition Act', act_name_bn: 'যৌতুক নিরোধ আইন', year: 2018
  },
  1444: {
    code: 'fca-2023', act_name: 'Family Courts Act', act_name_bn: 'পারিবারিক আদালত আইন', year: 2023
  },
  36: {
    code: 'sra-1877', act_name: 'Specific Relief Act', act_name_bn: 'সুনির্দিষ্ট প্রতিকার আইন', year: 1877
  },
  48: {
    code: 'tpa-1882', act_name: 'Transfer of Property Act', act_name_bn: 'সম্পত্তি হস্তান্তর আইন', year: 1882
  },
  90: {
    code: 'ra-1908', act_name: 'Registration Act', act_name_bn: 'নিবন্ধন আইন', year: 1908,
    time_limits: {
      '23': { en: "Most documents must be presented for registration within three months of signing (section 23). Sections 24 to 26 have exceptions.", bn: "অধিকাংশ দলিল সম্পাদনের তিন মাসের মধ্যে নিবন্ধনের জন্য দাখিল করতে হবে (ধারা ২৩)। ধারা ২৪ থেকে ২৬-এ ব্যতিক্রম আছে।" },
      '72': { en: "An appeal to the Registrar against a refusal to register must be made within thirty days of the order (section 72).", bn: "নিবন্ধনে অস্বীকৃতির বিরুদ্ধে আদেশের ত্রিশ দিনের মধ্যে রেজিস্ট্রারের কাছে আপীল করতে হবে (ধারা ৭২)।" },
      '77': { en: "If the Registrar also refuses, a suit can be filed in the Civil Court within thirty days of that order (section 77).", bn: "রেজিস্ট্রারও অস্বীকার করলে সেই আদেশের ত্রিশ দিনের মধ্যে দেওয়ানি আদালতে মামলা করা যায় (ধারা ৭৭)।" },
      '17A': { en: "A contract for the sale of land must be presented for registration within sixty days of signing (section 17A).", bn: "জমি বিক্রয়ের চুক্তি সম্পাদনের ষাট দিনের মধ্যে নিবন্ধনের জন্য দাখিল করতে হবে (ধারা ১৭ক)।" }
    }
  },
  138: {
    code: 'sa-1925', act_name: 'Succession Act', act_name_bn: 'উত্তরাধিকার আইন', year: 1925
  },
  232: {
    code: 'nata-1949', act_name: 'Non-Agricultural Tenancy Act', act_name_bn: 'অকৃষি প্রজাস্বত্ব আইন', year: 1949
  },
  241: {
    code: 'sata-1950', act_name: 'State Acquisition and Tenancy Act', act_name_bn: 'রাষ্ট্রীয় অধিগ্রহণ ও প্রজাস্বত্ব আইন', year: 1950,
    time_limits: {
      '96': { en: "A co-sharer who wants to buy a share sold to an outsider must apply to the Court within two months of the notice, or of learning about the sale if there was no notice (section 96). The section also has a final limit of three years.", bn: "বাইরের কারও কাছে বিক্রি হওয়া অংশ কিনতে চাইলে সহ-শরিককে নোটিশের, বা নোটিশ না থাকলে বিক্রির কথা জানার, দুই মাসের মধ্যে আদালতে আবেদন করতে হবে (ধারা ৯৬)। তিন বছরের একটি শেষ সময়সীমাও আছে।" }
    }
  },
  1055: {
    code: 'redma-2010', act_name: 'Real Estate Development and Management Act', act_name_bn: 'রিয়েল এস্টেট উন্নয়ন ও ব্যবস্থাপনা আইন', year: 2010
  },
  1220: {
    code: 'aripa-2017', act_name: 'Acquisition and Requisition of Immovable Property Act', act_name_bn: 'স্থাবর সম্পত্তি অধিগ্রহণ ও হুকুমদখল আইন', year: 2017,
    time_limits: {
      '5': { en: "An objection to the acquisition must reach the Deputy Commissioner within 15 working days of the section 4 notice (section 5).", bn: "অধিগ্রহণের বিরুদ্ধে আপত্তি ধারা ৪-এর নোটিশ জারির ১৫ কার্যদিবসের মধ্যে জেলা প্রশাসকের কাছে দিতে হবে (ধারা ৫)।" },
      '30': { en: "Someone who does not accept the compensation award can apply to the Arbitrator within 45 working days of the notice of the award (section 30).", bn: "ক্ষতিপূরণের রোয়েদাদ মানতে রাজি না হলে নোটিশ জারির ৪৫ কার্যদিবসের মধ্যে আরবিট্রেটরের কাছে আবেদন করা যায় (ধারা ৩০)।" }
    }
  },
  1454: {
    code: 'lcpra-2023', act_name: 'Land Crime Prevention and Remedy Act', act_name_bn: 'ভূমি অপরাধ প্রতিরোধ ও প্রতিকার আইন', year: 2023
  },
  11: {
    code: 'pc-1860', act_name: 'Penal Code', act_name_bn: 'দণ্ডবিধি', year: 1860
  },
  75: {
    code: 'crpc-1898', act_name: 'Code of Criminal Procedure', act_name_bn: 'ফৌজদারি কার্যবিধি', year: 1898,
    time_limits: {
      '61': { en: "Police cannot hold a person arrested without a warrant for more than twenty-four hours without a Magistrate's order. Travel time to the court is not counted (section 61).", bn: "পরোয়ানা ছাড়া গ্রেপ্তার করা ব্যক্তিকে ম্যাজিস্ট্রেটের আদেশ ছাড়া পুলিশ চব্বিশ ঘণ্টার বেশি আটক রাখতে পারে না। আদালতে নেওয়ার সময় এর বাইরে (ধারা ৬১)।" },
      '173B': { en: "An investigation must be completed within sixty working days of the information about the offence. A Magistrate can extend this (section 173B).", bn: "অপরাধের খবর পাওয়ার ষাট কর্মদিবসের মধ্যে তদন্ত শেষ করতে হবে। ম্যাজিস্ট্রেট সময় বাড়াতে পারেন (ধারা ১৭৩খ)।" }
    }
  },
  957: {
    code: 'const-bd', act_name: 'Constitution of the People\'s Republic of Bangladesh', act_name_bn: 'গণপ্রজাতন্ত্রী বাংলাদেশের সংবিধান', year: 1972, unit: 'article'
  },
  1276: {
    code: 'nca-2018', act_name: 'Narcotics Control Act', act_name_bn: 'মাদকদ্রব্য নিয়ন্ত্রণ আইন', year: 2018
  },
  26: {
    code: 'ca-1872', act_name: 'Contract Act', act_name_bn: 'চুক্তি আইন', year: 1872
  },
  46: {
    code: 'nia-1881', act_name: 'Negotiable Instruments Act', act_name_bn: 'হস্তান্তরযোগ্য দলিল আইন', year: 1881,
    time_limits: {
      '138': { en: "After the bank returns a cheque unpaid, written notice must be given to the person who wrote it within thirty days of the bank's information. That person then has thirty days from receiving the notice to pay (section 138).", bn: "ব্যাংক চেক ফেরত দিলে সেই খবর পাওয়ার ত্রিশ দিনের মধ্যে চেকদাতাকে লিখিত নোটিশ দিতে হবে। নোটিশ পাওয়ার পর টাকা দিতে তিনি ত্রিশ দিন সময় পান (ধারা ১৩৮)।" },
      '141': { en: "The complaint to the court must be made within one month of the date the time to pay ran out (section 141).", bn: "টাকা দেওয়ার সময় শেষ হওয়ার তারিখ থেকে এক মাসের মধ্যে আদালতে নালিশ করতে হবে (ধারা ১৪১)।" }
    }
  },
  86: {
    code: 'cpc-1908', act_name: 'Code of Civil Procedure', act_name_bn: 'দেওয়ানি কার্যবিধি', year: 1908
  },
  88: {
    code: 'la-1908', act_name: 'Limitation Act', act_name_bn: 'তামাদি আইন', year: 1908
  },
  901: {
    code: 'mlca-2003', act_name: 'Money Loan Court Act', act_name_bn: 'অর্থ ঋণ আদালত আইন', year: 2003,
    time_limits: {
      '19': { en: "A borrower can ask to set aside a decree made in their absence within 30 days of the decree or of learning about it (section 19). A deposit is also needed.", bn: "একতরফা ডিক্রী রদের জন্য ডিক্রীর তারিখ বা তা জানার ৩০ দিনের মধ্যে দরখাস্ত করতে হবে (ধারা ১৯)। টাকা জমাও দিতে হয়।" },
      '41': { en: "An appeal must be made within 60 days to the High Court Division if the decree is above 50 lakh taka, or within 30 days to the District Judge if it is 50 lakh taka or less (section 41).", bn: "ডিক্রী ৫০ লক্ষ টাকার বেশি হলে ৬০ দিনের মধ্যে হাইকোর্ট বিভাগে, ৫০ লক্ষ বা কম হলে ৩০ দিনের মধ্যে জেলাজজ আদালতে আপীল করতে হবে (ধারা ৪১)।" }
    }
  },
  1091: {
    code: 'pca-2012', act_name: 'Pornography Control Act', act_name_bn: 'পর্নোগ্রাফি নিয়ন্ত্রণ আইন', year: 2012
  },
  1692: {
    code: 'pdpa-2026', act_name: 'Personal Data Protection Act', act_name_bn: 'ব্যক্তিগত উপাত্ত সুরক্ষা আইন', year: 2026,
    time_limits: {
      '23': { en: "Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 23 has started.", bn: "ধারা ১ অনুযায়ী আইন জারির আঠারো মাস পার হওয়ার পর সরকার যে তারিখ ঘোষণা করবে, সেদিন থেকে এই ধারা কার্যকর হবে। ধারাটি চালু হয়েছে কি না জেনে নিন।" },
      '31': { en: "Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 31 has started.", bn: "ধারা ১ অনুযায়ী আইন জারির আঠারো মাস পার হওয়ার পর সরকার যে তারিখ ঘোষণা করবে, সেদিন থেকে এই ধারা কার্যকর হবে। ধারাটি চালু হয়েছে কি না জেনে নিন।" },
      '32': { en: "Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 32 has started.", bn: "ধারা ১ অনুযায়ী আইন জারির আঠারো মাস পার হওয়ার পর সরকার যে তারিখ ঘোষণা করবে, সেদিন থেকে এই ধারা কার্যকর হবে। ধারাটি চালু হয়েছে কি না জেনে নিন।" },
      '33': { en: "Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 33 has started.", bn: "ধারা ১ অনুযায়ী আইন জারির আঠারো মাস পার হওয়ার পর সরকার যে তারিখ ঘোষণা করবে, সেদিন থেকে এই ধারা কার্যকর হবে। ধারাটি চালু হয়েছে কি না জেনে নিন।" },
      '34': { en: "Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 34 has started.", bn: "ধারা ১ অনুযায়ী আইন জারির আঠারো মাস পার হওয়ার পর সরকার যে তারিখ ঘোষণা করবে, সেদিন থেকে এই ধারা কার্যকর হবে। ধারাটি চালু হয়েছে কি না জেনে নিন।" },
      '35': { en: "Section 1 says this section starts only on a date that the government will announce, at least eighteen months after the law was published. Check whether section 35 has started.", bn: "ধারা ১ অনুযায়ী আইন জারির আঠারো মাস পার হওয়ার পর সরকার যে তারিখ ঘোষণা করবে, সেদিন থেকে এই ধারা কার্যকর হবে। ধারাটি চালু হয়েছে কি না জেনে নিন।" }
    }
  },
  1710: {
    code: 'csa-2026', act_name: 'Cyber Protection Act', act_name_bn: 'সাইবার সুরক্ষা আইন', year: 2026
  },
  921: {
    code: 'bdra-2004', act_name: 'Births and Deaths Registration Act', act_name_bn: 'জন্ম ও মৃত্যু নিবন্ধন আইন', year: 2004,
    time_limits: {
      '8': { en: "A birth or a death must be reported to the registrar within 45 days (section 8). Later registration is still possible under section 13.", bn: "জন্ম বা মৃত্যুর ৪৫ দিনের মধ্যে নিবন্ধককে জানাতে হবে (ধারা ৮)। পরেও ধারা ১৩ অনুযায়ী নিবন্ধন করা যায়।" },
      '20': { en: "An appeal against the registrar's order must be made within 30 days of the order (section 20).", bn: "নিবন্ধকের আদেশের ৩০ দিনের মধ্যে আপীল করতে হবে (ধারা ২০)।" }
    }
  },
  938: {
    code: 'vca-2006', act_name: 'Village Courts Act', act_name_bn: 'গ্রাম আদালত আইন', year: 2006,
    time_limits: {
      '8': { en: "If the decision was made by three votes to two, an appeal can be made within thirty days (section 8).", bn: "সিদ্ধান্ত তিন-দুই ভোটে হলে ত্রিশ দিনের মধ্যে আপীল করা যায় (ধারা ৮)।" },
      '6ক': { en: "Apply to the Union Parishad Chairman within 30 days of the offence for criminal matters, or within 60 days for civil matters. The 60 days do not apply to getting back possession of land (section 6A).", bn: "ফৌজদারি বিষয়ে অপরাধের ৩০ দিনের মধ্যে এবং দেওয়ানি বিষয়ে ৬০ দিনের মধ্যে ইউনিয়ন পরিষদ চেয়ারম্যানের কাছে আবেদন করতে হবে। জমির দখল ফেরতের মামলায় ৬০ দিনের নিয়ম খাটে না (ধারা ৬ক)।" }
    }
  },
  1011: {
    code: 'rti-2009', act_name: 'Right to Information Act', act_name_bn: 'তথ্য অধিকার আইন', year: 2009,
    time_limits: {
      '9': { en: "The officer must give the information within 20 working days, or 30 working days if more than one office is involved (section 9).", bn: "কর্মকর্তাকে ২০ কার্যদিবসের মধ্যে তথ্য দিতে হবে। একাধিক দপ্তর জড়িত থাকলে ৩০ কার্যদিবস (ধারা ৯)।" },
      '24': { en: "An appeal must be made within 30 days after the time to answer runs out, or after the decision (section 24).", bn: "তথ্য দেওয়ার সময় শেষ হওয়ার বা সিদ্ধান্ত পাওয়ার ৩০ দিনের মধ্যে আপীল করতে হবে (ধারা ২৪)।" },
      '25': { en: "A complaint about an appeal goes to the Information Commission within 30 days of the decision or of the time for it running out (section 25).", bn: "আপীলের বিষয়ে অভিযোগ সিদ্ধান্তের বা সময় শেষ হওয়ার ৩০ দিনের মধ্যে তথ্য কমিশনে করতে হবে (ধারা ২৫)।" }
    }
  },
  1126: {
    code: 'rppd-2013', act_name: 'Rights and Protection of Persons with Disabilities Act', act_name_bn: 'প্রতিবন্ধী ব্যক্তির অধিকার ও সুরক্ষা আইন', year: 2013
  },
  1131: {
    code: 'oema-2013', act_name: 'Overseas Employment and Migrants Act', act_name_bn: 'বৈদেশিক কর্মসংস্থান ও অভিবাসী আইন', year: 2013,
    time_limits: {
      '41': { en: "After a complaint, the investigation must be finished within 30 working days. If the complaint is proved, it can be settled within 3 months after that (section 41).", bn: "অভিযোগ পাওয়ার ৩০ কার্যদিবসের মধ্যে তদন্ত শেষ করতে হবে। প্রমাণিত হলে তদন্ত শেষের ৩ মাসের মধ্যে নিষ্পত্তি করা যাবে (ধারা ৪১)।" }
    }
  },
  1262: {
    code: 'rta-2018', act_name: 'Road Transport Act', act_name_bn: 'সড়ক পরিবহণ আইন', year: 2018
  },
  1684: {
    code: 'htms-2026', act_name: 'Prevention and Suppression of Human Trafficking and Migrant Smuggling Act', act_name_bn: 'মানব পাচার ও অভিবাসী চোরাচালান প্রতিরোধ ও দমন আইন', year: 2026
  }
};

// Object keys that are numbers are always sorted, so the order is given here.
const ORDER = ['748', '1014', '952', '292', '1127', '834', '1674', '20', '25', '27', '64', '180', '305', '476', '835', '883', '1063', '1105', '1119', '1132', '1207', '1256', '1444', '36', '48', '90', '138', '232', '241', '1055', '1220', '1454', '11', '75', '957', '1276', '26', '46', '86', '88', '901', '1091', '1692', '1710', '921', '938', '1011', '1126', '1131', '1262', '1684'];

/* Known conversion errors in the source site's Bangla text (old font conversion).
   Only unambiguous ones are fixed; every fix is counted per section. */
const FIXES = [
  [/ৰ/g, 'ক্ষ'],       // ৰ used for ক্ষ, e.g. ৰতি -> ক্ষতি
  [/রম্্ন|রম্ন/g, 'রু'],     // বিরম্নদ্ধে -> বিরুদ্ধে
  [/সত্দ/g, 'স্ত'],          // দরখাসত্দ -> দরখাস্ত
  [/শিস্ন/g, 'শ্লি'],        // সংশিস্নষ্ট -> সংশ্লিষ্ট
  [/তু্য/g, 'ত্যু'],          // মৃতু্য -> মৃত্যু
  [/বু্য/g, 'ব্যু'],          // ট্রাইবু্যনাল -> ট্রাইব্যুনাল
  [/ঊধের্্ব/g, 'ঊর্ধ্ব'],
  [/নত্দ/g, 'ন্ত'],          // সিদ্ধানত্দ -> সিদ্ধান্ত
  [/ন্ত্ম/g, 'ন্ত'],          // সন্ত্মান -> সন্তান
  [/উলিস্ন/g, 'উল্লি'],       // উলিস্নখিত -> উল্লিখিত
  [/উলেস্ন/g, 'উল্লে'],       // উলেস্নখ -> উল্লেখ
  [/সমপর্ক/g, 'সম্পর্ক'],
  [/সমপ্রসা+রি/g, 'সম্প্রসারি'],
  [/সমপ্রসারণ/g, 'সম্প্রসারণ'],
  [/অা/g, 'আ'],
  [/্্/g, '্'],
  [/৷/g, '।']          // ৷ (currency sign) used as the danda
];

const BN = '০১২৩৪৫৬৭৮৯';
const ascii = s => s.replace(/[০-৯]/g, d => String(BN.indexOf(d)));

/* The number at the start of a section: 10, 10ক, 21খ, 10A, 120B. Footnote marks such as "3[" or "72[73[" may come first, or a stray full stop. */
function sectionNumber(body) {
  const m = ascii(String(body || '').slice(0, 60)).match(/^[\s.]*(?:\d+\s*\[\s*)*(\d+(?:[ক-হ]{1,2}|-?[A-Z]{1,2})?)\s*[।.৷]/);
  return m ? m[1].replace('-', '') : null; // "171-I" is section 171I
}

/* Rows without a number: the preamble and schedules, recognised by their heading. */
function unnumbered(head) {
  if (/^\s*(?:preamble|প্রস্তাবনা)/i.test(head)) return 'preamble';
  if (/^\s*(?:the\s+)?(?:\w+\s+)?schedule\b/i.test(head) || /^\s*(?:\S+\s+)?তফসিল/.test(head)) return 'schedule';
  return null;
}

/* A section that a later law removed is shown only as "[***]". It has no number, so it must not be joined to the section before it. */
const removed = row => /^[\s\d০-৯[\]*]*\*[\s\d০-৯[\]*]*$/.test(String(row.body || ''));

/* The language of the official text itself. Older laws are published in English only. */
function languageOf(sections) {
  const text = sections.map(s => s.body).join(' ');
  const bangla = (text.match(/[ঀ-৿]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return bangla >= latin ? 'bn' : 'en';
}

function clean(text, lang) {
  let fixes = 0;
  let out = String(text || '');
  if (lang !== 'en') for (const [re, rep] of FIXES) out = out.replace(re, () => { fixes++; return rep; });
  // Footnote reference numbers from the source page, e.g. "158[" -> "[" (the brackets mark amended text).
  for (let i = 0; i < 2; i++) out = out.replace(/(^|[^\d])\d{1,3}\[\s*/g, (m, pre) => pre + '['); // twice for nested ones like 44[45[
  out = out.replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  return { text: out, fixes };
}

/* On the official site a long section can continue in rows of its own, with a margin note but no number
   (for example section 115 of the Penal Code). Join them to their section, so no law text is lost. */
function joinRows(rows) {
  const out = [], unread = [];
  let before = '';
  for (const source of rows) {
    if (removed(source)) continue;
    let row = source;
    // A row may repeat the margin note of the row before it above its own number (section 371 of the Penal Code).
    const lines = String(row.body || '').split('\n');
    if (!sectionNumber(row.body) && before && lines.length > 1 && lines[0].trim() === before && sectionNumber(lines[1])) row = { ...row, body: lines.slice(1).join('\n') };
    before = String(row.head || '').trim();
    if (sectionNumber(row.body) || unnumbered(row.head)) out.push({ ...row });
    else if (out.length) out[out.length - 1].body += '\n' + [row.head, row.body].map(x => String(x || '').trim()).filter(Boolean).join('\n');
    else unread.push(row);
  }
  return { rows: out, unread };
}

/* Turns one downloaded law into section records. `kept` holds what the team has already checked. */
function buildSections(act, cfg, kept, topics) {
  const lang = cfg.lang || languageOf(act.sections);
  const { rows, unread } = joinRows(act.sections);
  if (unread.length) throw new Error('Law ' + act.id + ': ' + unread.length + ' rows at the start could not be read, the first is "' + unread[0].head + '".');
  const mine = topics.filter(t => t.laws.includes(String(act.id)));
  const schedules = rows.filter(s => !sectionNumber(s.body) && unnumbered(s.head) === 'schedule').length;
  let schedule = 0;
  const entries = [];
  for (const s of rows) {
    let n = sectionNumber(s.body);
    let unit = cfg.unit || 'section';
    if (!n) {
      unit = unnumbered(s.head);
      n = unit === 'schedule' && schedules > 1 ? 'schedule-' + (++schedule) : unit;
    }
    if (cfg.include && !cfg.include(n)) continue;
    const body = clean(s.body, lang);
    const head = clean(s.head.replace(/[।৷]\s*$/, ''), lang);
    const id = cfg.code + '-s' + n;
    const tl = (cfg.time_limits || {})[n];
    const entry = {
      id,
      act_id: String(act.id),
      lang,
      act_name: cfg.act_name,
      act_name_bn: cfg.act_name_bn,
      year: cfg.year,
      section: n,
      heading: head.text,
      chapter: clean(s.chapter, lang).text,
      text_bn: lang === 'bn' ? body.text : '',
      text_en: lang === 'en' ? body.text : '',
      source_url: act.url,
      source_type: 'official',
      source_note: 'Official ' + (lang === 'bn' ? 'Bangla' : 'English') + ' text from the Laws of Bangladesh website, extracted ' + String(act.extracted_at).slice(0, 10) + '. ' + (body.fixes + head.fixes) + ' known font-conversion errors corrected for display.',
      verified_by: '',
      verified_on: '',
      issue_types: mine.map(t => t.id),
      core: mine.filter(t => t.core_sections.includes(id)).map(t => t.id) // the topics this section is always offered for
    };
    if (unit !== 'section') entry.unit = unit;
    if (tl) { entry.time_limit_en = tl.en; entry.time_limit_bn = tl.bn; entry.time_limit_is_summary = true; entry.time_limit_checked = false; }
    if (cfg.amended && cfg.amended.sections.includes(n)) entry.amended_by = { name: cfg.amended.by, name_bn: cfg.amended.by_bn, url: cfg.amended.url };
    const k = kept[id];
    if (k) { // keep a team member's checks, and their English translation of a Bangla law
      if (tl && k.time_limit_checked && k.time_limit_en === tl.en && k.time_limit_bn === tl.bn) entry.time_limit_checked = true;
      entry.verified_by = k.verified_by; entry.verified_on = k.verified_on;
      if (lang === 'bn' && k.text_en) entry.text_en = k.text_en;
    }
    entries.push(entry);
  }
  return entries;
}

/* The small record that is sent to every browser. */
function indexRecord(act, cfg, sections, topics) {
  return {
    id: String(act.id), code: cfg.code, act_name: cfg.act_name, act_name_bn: cfg.act_name_bn, year: cfg.year,
    lang: sections[0].lang, status: 'in_force', section_count: sections.length, verified_count: sections.filter(e => e.verified_by).length,
    source_url: act.url, source_note: sections[0].source_note.replace(/ \d+ known.*$/, ''),
    topics: topics.filter(t => t.laws.includes(String(act.id))).map(t => t.id)
  };
}

function readPrevious(id) {
  const file = path.join(OUT, id + '.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []; // a damaged file stops the import, so checks are never lost
}

function main() {
  const ready = [];
  for (const id of ORDER) {
    const cfg = ACTS[id], file = path.join(SOURCE, id + '.json');
    if (!fs.existsSync(file)) throw new Error('Law ' + id + ' is not downloaded yet. Run: node scripts/fetch-bdlaws.js --ids ' + id);
    const act = JSON.parse(fs.readFileSync(file, 'utf8'));
    const kept = {};
    readPrevious(act.id).forEach(e => { if (e.verified_by || e.time_limit_checked) kept[e.id] = e; });
    const sections = buildSections(act, cfg, kept, TOPICS);
    if (!sections.length) throw new Error('No sections were read for law ' + act.id + ' (' + cfg.act_name + ').');
    if (new Set(sections.map(e => e.id)).size !== sections.length) throw new Error('Two sections share one id in law ' + act.id + '.');
    ready.push({ act, cfg, sections });
  }
  fs.mkdirSync(OUT, { recursive: true });
  ready.forEach(r => fs.writeFileSync(path.join(OUT, r.act.id + '.json'), JSON.stringify(r.sections, null, 2) + '\n'));
  const index = ready.map(r => indexRecord(r.act, r.cfg, r.sections, TOPICS));
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  console.log('Wrote ' + index.reduce((n, l) => n + l.section_count, 0) + ' sections from ' + index.length + ' laws to data/laws/');
  index.forEach(l => console.log('  ' + l.act_name + ': ' + l.section_count + ' (' + l.verified_count + ' checked)'));
}

if (require.main === module) main();
module.exports = { sectionNumber, unnumbered, joinRows, languageOf, clean, buildSections, indexRecord };