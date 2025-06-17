import { envConfiguration } from '../configs/env.config';
const db = require('../../models/index.js');
const sequelize = db.sequelize;

//constants file
require('dotenv').config();
export const roles = {
  HR_RECRUITER: 'HR_RECRUITER',
  HIRING_MANAGER: 'HIRING_MANAGER',
  BU_OWNER: 'BU_OWNER',
  FINANCE: 'FINANCE',
  HEAD_HR: 'HEAD_HR',
  PANELIST: 'PANELIST',
  ADMIN: 'ADMIN',
  HR_OPS: 'HR_OPS',
  BU_TA_HEAD: 'BU_TA_HEAD',
  REPORT_VIEWER: 'REPORT_VIEWER',
  GOOGLE_USER: 'GOOGLE_USER',
};

export const approvalStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export const requisitionStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  ACTIVE: 'ACTIVE',
  CLOSED: 'CLOSED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
};

export const applicationStatus = {
  SCREENING: 'A1.SCREENING_PENDING',
  SCREEN_HOLD: 'A2.SCREENING_HOLD',
  SCREEN_REJECT: 'A3.SCREEN_REJECT',
  SCREEN_SELECT: 'A4.SCREEN_SELECT',
  TECHNICAL_HOLD: 'C1.TECHNICAL_HOLD',
  OFFER_DISCUSSION: 'E1.OFFER_DISCUSSION',
  OFFERED: 'E2.OFFERED',
  BU_REJECT: 'E3.BU_REJECT',
  TA_OFFER_APPROVED: 'E4.TA_OFFER_APPROVED',
  TA_OFFER_REJECTED: 'E5.TA_OFFER_REJECTED',
  OFFER_DECLINED: 'F1.OFFER_DECLINE',
  CANDIDATE_DROP: 'F2.CANDIDATE_DROP',
  ABSCONDED: 'F3.ABSCONDED',
  JOINED: 'G1.JOINED',
  YTS: 'YTS', //only used as an input for API
  MOVED: 'H1.MOVED',
};
export const feedbackStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export const clientStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
};

export const envMapper: { [key: string]: string } = {
  development: 'dev',
  staging: 'stage',
  production: 'xceedhire',
  local: '',
};
const getDomainAndRoutePrefix = () => {
  return `https://${envConfiguration.DOMAIN_PREFIX}.${envConfiguration.DOMAIN_NAME}${envConfiguration.PREFIX_ROUTE}`;
};

export const successRedirectURLForCallback: { [key: string]: string } = {
  development: `${getDomainAndRoutePrefix()}/user/authentication`,
  staging: `${getDomainAndRoutePrefix()}/user/authentication`,
  production:
    'https://xceedhireprod.eximietasdesign.online/user/authentication',
  local: 'http://localhost:5000/user/authenticate',
};

export const callbackURL: { [key: string]: string } = {
  development: `${getDomainAndRoutePrefix()}/auth/google/callback`,
  staging: `${getDomainAndRoutePrefix()}/auth/google/callback`,
  production:
    'https://xceedhireprod.eximietasdesign.online/auth/google/callback',
  local: 'http://localhost:5000/auth/google/callback',
};

export const PROD_FRONTEND_URL = 'xceedhire.eximietasdesign.online';
export const DEV_FRONTEND_URL = 'dev.stovl.co.in';
export const STAGE_FRONTEND_URL = 'stage.stovl.co.in';

export const frontendURL: { [key: string]: string } = {
  development: DEV_FRONTEND_URL,
  staging: STAGE_FRONTEND_URL,
  production: PROD_FRONTEND_URL,
};

export const DOMAIN_NAME = envConfiguration.DOMAIN_NAME;

export const STATUS_VIEW: Record<string, string> = {
  SCREENING: 'Screening in progress',
  SCREEN_SELECT: 'Screening Selected',
  SCREEN_REJECT: 'Screening Rejected',
  OFFERED: 'Offered',
  JOINED: 'Joined',
  CANCELLED: 'Cancelled',
  OFFER_DECLINED: 'Offer Declined',
  OFFER_DISCUSSION: 'Offer discussion',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  ABSCONDED: 'Absconded',
  BU_REJECT: 'BU-Rejected',
  CANDIDATE_DROP: 'Candidate Dropped',
};

export const candidateStatus = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
};

export const BU_OFFER_VERIFICATION_SUBJECT =
  'Offer verification for application';
export const UPDATED_OFFER_VERIFICATION_SUBJECT =
  'Updated offer for application';
export const OFFER_APPROVED_SUBJECT = 'New Offer has been approved';
export const ADMIN_USER_EMAIL = 'admin@eximietas.design';

export const MIGRATOR_USER_EMAIL = 'migrators@eximietas.design';

export const HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION = [
  [
    sequelize.literal(`
              CASE
                WHEN "owner" = ANY(ARRAY[:allAllowedReportees])
                  THEN "phone"
                  ELSE NULL
              END
          `),
    'phone',
  ],
  [
    sequelize.literal(`
              CASE
                WHEN "owner" = ANY(ARRAY[:allAllowedReportees])
                  THEN "email"
                  ELSE NULL
              END
          `),
    'email',
  ],
  [
    sequelize.literal(`
              CASE
                WHEN "owner" = ANY(ARRAY[:allAllowedReportees])
                  THEN "resumeFileKey"
                  ELSE NULL
              END
          `),
    'resumeFileKey',
  ],
];

//donot use the below where clause for application as currentApplicationStatus is not present in application
export const HR_RECRUITER_WHERE_CLAUSE_FOR_CANDIDATE_IN_GLOBAL_SEARCH = [
  [
    sequelize.literal(`
      CASE WHEN "owner" = :userEmail THEN "phone" ELSE NULL END
    `),
    'phone',
  ],
  [
    sequelize.literal(`
      CASE WHEN "owner" = :userEmail THEN "email" ELSE NULL END
    `),
    'email',
  ],
  [
    sequelize.literal(`
      CASE WHEN "owner" = :userEmail THEN "resumeFileKey" ELSE NULL END
    `),
    'resumeFileKey',
  ],
  [
    sequelize.literal(`
  CASE
    WHEN "owner" = :userEmail THEN "currentApplicationStatus"
    WHEN "owner" != :userEmail
      AND "isTechnicalHold" = FALSE
      AND LEFT("currentApplicationStatus", 1) NOT IN('E', 'G')
      THEN "currentApplicationStatus"
    ELSE NULL
  END
    `),
    'currentApplicationStatus',
  ],
  [
    sequelize.literal(`
      CASE WHEN "owner" = :userEmail THEN "offerStatus" ELSE NULL END
    `),
    'offerStatus',
  ],
  [
    sequelize.literal(`
      CASE WHEN "owner" = :userEmail THEN "isTechnicalHold" ELSE NULL END
    `),
    'isTechnicalHold',
  ],
];

export const BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_AND_APPLICATION = (
  businessUnitsInWhichUserIsAssingnedAsBUTaHead: string[],
) => {
  return [
    [
      sequelize.literal(`
              CASE
                  WHEN "owner" = :userEmail OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[])
                  THEN "phone"
                  ELSE NULL
              END
          `),
      'phone',
    ],
    [
      sequelize.literal(`
              CASE
                  WHEN "owner" = :userEmail OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[])
                  THEN "email"
                  ELSE NULL
              END
          `),
      'email',
    ],
    [
      sequelize.literal(`
              CASE
                  WHEN "owner" = :userEmail OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[])
                  THEN "resumeFileKey"
                  ELSE NULL
              END
          `),
      'resumeFileKey',
    ],
  ];
};

export const BU_TA_HEAD_WHERE_CLAUSE_FOR_CANDIDATE_IN_GLOBAL_SEARCH = (
  businessUnitsInWhichUserIsAssingnedAsBUTaHead: string[],
) => {
  return [
    [
      sequelize.literal(`
      CASE WHEN "owner" = :userEmail  OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[]) THEN "phone" ELSE NULL END
    `),
      'phone',
    ],
    [
      sequelize.literal(`
      CASE WHEN "owner" = :userEmail  OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[]) THEN "email" ELSE NULL END
    `),
      'email',
    ],
    [
      sequelize.literal(`
      CASE WHEN "owner" = :userEmail  OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[]) THEN "resumeFileKey" ELSE NULL END
    `),
      'resumeFileKey',
    ],
    [
      sequelize.literal(`
      CASE
        WHEN "owner" = :userEmail
          OR "businessUnit" = ANY(ARRAY[:businessUnit]::text[])
          THEN "currentApplicationStatus"
        WHEN "owner" != :userEmail
          AND "businessUnit" != ALL(ARRAY[:businessUnit]::text[])
          AND "isTechnicalHold" = FALSE
          AND LEFT("currentApplicationStatus", 1) NOT IN ('E', 'G')
          THEN "currentApplicationStatus"
        ELSE NULL
      END
    `),
      'currentApplicationStatus',
    ],
    [
      sequelize.literal(`
      CASE WHEN "owner" = :userEmail  OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[]) THEN "offerStatus" ELSE NULL END
    `),
      'offerStatus',
    ],
    [
      sequelize.literal(`
      CASE WHEN "owner" = :userEmail  OR "businessUnit" =ANY(ARRAY[:businessUnit]::text[]) THEN "isTechnicalHold" ELSE NULL END
    `),
      'isTechnicalHold',
    ],
  ];
};

export const ROUND_REJECT_REGEX = /^B\d+\.L\d+-REJECT$/;
export const ROUND_SELECTED_REGEX = /^B\d+\.L\d+-SELECT$/;
export const ROUND_SCHEDULED_REGEX = /^B\d+\.L\d+-SCHEDULED$/;
export const YTS_REGEX = /^B\d+\.L\d+-YTS$/;

export const REFERRAL_SOURCE = 'Referral';

export const SECTIONS = {
  REQUISITION: 'Requisition',
  CANDIDATE: 'Candidate',
  USER: 'User',
};

export const OFFER_STATUS = {
  GREEN: 1,
  YELLOW: 2,
  RED: 3,
};
export const REPORT_TYPE: Record<string, string> = {
  NEXT_90_DAYS: 'NEXT_90_DAYS',
  PREVIOUS_QUARTER: 'PREVIOUS_QUARTER',
  CURRENT_STATUS: 'CURRENT_STATUS',
  VIEW_90_DAYS: 'VIEW_90_DAYS',
};
export type TypeReportQueryType = keyof typeof REPORT_TYPE;

export function getQueryForReport(
  queryType: TypeReportQueryType,
  businessUnit: string,
  joiningLocation: string | null = null,
  minExperience: string | null,
  maxExperience: string | null,
  statuses: string[],
  vertical: string | null,
  isTechnicalHold: boolean,
) {
  let query = null;
  switch (queryType) {
    case REPORT_TYPE.NEXT_90_DAYS:
      query = ` SELECT
  "requisitiontitle",
  json_agg(
    json_build_object(
      'yearWeekOfJoining', "yearWeekOfJoining",
      'count', "count"
    )
  ) AS "weeks"
FROM (
  SELECT
    CONCAT(
      EXTRACT('isoyear' FROM "source"."dateOfJoining"), '-',
      EXTRACT('week' FROM "source"."dateOfJoining")
    ) AS "yearWeekOfJoining",
    "source"."requisitiontitle" AS "requisitiontitle",
    COUNT(*) AS "count"
  FROM
    "public"."applicationrequisitionview" AS "source"
  WHERE
    "source"."dateOfJoining" >= NOW()
    AND "source"."dateOfJoining" < NOW() + INTERVAL '90 days'
    AND "source"."requisitionbusinessunit" = '${businessUnit}'
    AND "source"."applicationStatus" not in ('F3.ABSCONDED')
  GROUP BY
    "source"."requisitiontitle", "yearWeekOfJoining"
  ORDER BY
    "source"."requisitiontitle", "yearWeekOfJoining"
) AS grouped_data
GROUP BY
  "requisitiontitle"
ORDER BY
  "requisitiontitle";`;
      break;

    case REPORT_TYPE.VIEW_90_DAYS:
      query = `SELECT
  "requisitiontitle",
  json_agg(
    json_build_object(
      'yearWeekOfJoining', "yearWeekOfJoining",
      'count', "count"
    )
  ) AS "weeks"
FROM (
  SELECT
    CONCAT(
      EXTRACT('isoyear' FROM "source"."dateOfJoining"), '-',
      EXTRACT('week' FROM "source"."dateOfJoining")
    ) AS "yearWeekOfJoining",
    "source"."requisitiontitle" AS "requisitiontitle",
    COUNT(*) AS "count"
  FROM
    "public"."applicationrequisitionviewv2" AS "source"
  WHERE
    "source"."dateOfJoining" >= NOW() - INTERVAL '30 days'
    AND "source"."dateOfJoining" < NOW() + INTERVAL '60 days'
    AND "source"."requisitionbusinessunit" = '${businessUnit}'
    AND "source"."applicationStatus" NOT IN ('F3.ABSCONDED')
      AND (${joiningLocation === null ? 'TRUE' : `"source"."joiningLocation" = '${joiningLocation}'`})
    AND (${minExperience === null ? 'TRUE' : `"source"."candidateexperience" >= ${Number(minExperience)}`})
    AND (${maxExperience === null ? 'TRUE' : `"source"."candidateexperience" <= ${Number(maxExperience)}`})
  GROUP BY
    "source"."requisitiontitle", "yearWeekOfJoining"
  ORDER BY
    "source"."requisitiontitle", "yearWeekOfJoining"
) AS grouped_data
GROUP BY
  "requisitiontitle"
ORDER BY
  "requisitiontitle";
`;
      break;
    case REPORT_TYPE.PREVIOUS_QUARTER:
      query = ` SELECT
  "requisitiontitle",
  json_agg(
    json_build_object(
      'yearWeekOfJoining', "yearWeekOfJoining",
      'count', "count"
    )
  ) AS "weeks"
FROM (
  SELECT
    CONCAT(
      EXTRACT('isoyear' FROM "source"."dateOfJoining"), '-',
      EXTRACT('week' FROM "source"."dateOfJoining")
    ) AS "yearWeekOfJoining",
    "source"."requisitiontitle" AS "requisitiontitle",
    COUNT(*) AS "count"
  FROM
    "public"."applicationrequisitionview" AS "source"
  WHERE
    "source"."dateOfJoining" >= DATE_TRUNC('quarter', NOW())
    AND "source"."dateOfJoining" < DATE_TRUNC('quarter', (NOW() + INTERVAL '3 month'))
    AND "source"."requisitionbusinessunit" = '${businessUnit}'
    AND "source"."applicationStatus" not in ('F3.ABSCONDED')

  GROUP BY
    "source"."requisitiontitle", "yearWeekOfJoining"
  ORDER BY
    "source"."requisitiontitle", "yearWeekOfJoining"
) AS grouped_data
GROUP BY
  "requisitiontitle"
ORDER BY
  "requisitiontitle";`;
      break;
    case REPORT_TYPE.CURRENT_STATUS: {
      const dynamicStatuses = statuses.map((s) => `'${s}'`).join(', ');

      const groupByFields =
        businessUnit === 'VLSI'
          ? `"requisitionvertical"`
          : `"client", "requisitiontitle"`;

      const selectFields =
        businessUnit === 'VLSI'
          ? `"requisitionvertical" AS "Vertical"`
          : `"client" AS "Client", "requisitiontitle" AS "Title"`;

      const whereConditions = [
        `"applicationbusinessunit" = '${businessUnit}'`,
        vertical ? `"applicationvertical" = '${vertical}'` : null,
        `"applicationStatus" IN (${dynamicStatuses})`,
        `"requisitionStatus" = 'ACTIVE'`,
        `"isTechnicalHold" = false`,
      ].filter(Boolean);

      query = `
          WITH candidate_details AS (
            SELECT
              ${groupByFields},
              "applicationStatus",
              "applicationID", 
              json_build_object(
                'applicationID', "applicationID",
                'name', "candidatename",
                'experience', "candidateexperience",
                'noticePeriod', "noticePeriod",
                'currentCompany', "currentCompany",
                'resume', "resumeFileKey",
                'interviews', (
                  SELECT json_agg(
                    json_build_object(
                      'interviewID', i.value->>'interviewID',
                      'date', i.value->>'date',
                      'interviewers', i.value->'interviewers',
                      'interviewStartTime', i.value->>'interviewStartTime',
                      'interviewEndTime', i.value->>'interviewEndTime',
                      'roundName', i.value->>'roundName',
                      'roundNumber', i.value->>'roundNumber'
                    )
                    ORDER BY (i.value->>'interviewID')::int
                  )
                  FROM jsonb_array_elements("interviews"::jsonb) AS i
                )
              ) AS candidate_json
            FROM "public"."applicationrequisitionviewv3"
            WHERE ${whereConditions.join(' AND ')}
          ),
      
          status_counts AS (
            SELECT
              ${groupByFields},
              "applicationStatus",
              COUNT(*) AS status_count,
              json_agg(candidate_json ORDER BY "applicationID" DESC) AS candidate_details
            FROM candidate_details
            GROUP BY ${groupByFields}, "applicationStatus"
          )
      
          SELECT
            ${selectFields},
            json_object_agg(
              "applicationStatus",
              json_build_object(
                'count', status_count,
                'details', candidate_details
              )
            ) AS "StatusSummary",
            SUM(status_count) AS "Row_totals"
          FROM status_counts
          GROUP BY ${groupByFields}
          ORDER BY ${groupByFields};
        `;

      break;
    }
    default:
      query = null;
  }
  return query;
}
export const getQueryForTechnicalHoldApplications = (
  businessUnit: string,
  vertical: string | null,
  isTechnicalHold: boolean,
) => {
  const groupByFields =
    businessUnit === 'VLSI'
      ? `"requisitionvertical"`
      : `"client", "requisitiontitle"`;

  const selectFields =
    businessUnit === 'VLSI'
      ? `"requisitionvertical" AS "Vertical"`
      : `"client" AS "Client", "requisitiontitle" AS "Title"`;

  const whereConditions = [
    `"applicationbusinessunit" = '${businessUnit}'`,
    vertical ? `"applicationvertical" = '${vertical}'` : null,
    `"isTechnicalHold" = ${isTechnicalHold}`,
    `"requisitionStatus" = 'ACTIVE'`,
  ].filter(Boolean);

  return `
    WITH candidate_details AS (
      SELECT
        ${groupByFields},
        "applicationID", 
        json_build_object(
          'applicationID', "applicationID",
          'name', "candidatename",
          'experience', "candidateexperience",
          'noticePeriod', "noticePeriod",
          'currentCompany', "currentCompany",
          'resume', "resumeFileKey",
          'interviews', (
            SELECT json_agg(
              json_build_object(
                'interviewID', i.value->>'interviewID',
                'date', i.value->>'date',
                'interviewers', i.value->'interviewers',
                'interviewStartTime', i.value->>'interviewStartTime',
                'interviewEndTime', i.value->>'interviewEndTime',
                'roundName', i.value->>'roundName',
                'roundNumber', i.value->>'roundNumber'
              )
              ORDER BY (i.value->>'interviewID')::int
            )
            FROM jsonb_array_elements("interviews"::jsonb) AS i
          )
        ) AS candidate_json
      FROM "public"."applicationrequisitionviewv3"
      WHERE ${whereConditions.join(' AND ')}
    ),

    grouped_hold AS (
      SELECT
        ${groupByFields},
        COUNT(*) AS status_count,
        json_agg(candidate_json ORDER BY "applicationID" DESC) AS candidate_details
      FROM candidate_details
      GROUP BY ${groupByFields}
    )

    SELECT
      ${selectFields},
      json_build_object(
        'C1.TECHNICAL_HOLD',
        json_build_object(
          'count', status_count,
          'details', candidate_details
        )
      ) AS "StatusSummary",
      status_count AS "Row_totals"
    FROM grouped_hold
    ORDER BY ${groupByFields};
  `;
};

export const AUTOMATICALLY_SUBMITTED = 'AUTOMATICALLY SUBMITTED';

export const FEEDBACK_STATUS_MAPPER_FOR_REPORT: Record<string, string> = {
  APPROVED: 'Selected',
  REJECTED: 'Rejected',
};
export const APPLICANT_ABSCONDED = 'APPLICANT ABSCONDED';
export function getQueryForOfferStatusReport(businessUnit: string) {
  return `SELECT
    applicationVertical AS vertical,
    SUM(CASE WHEN applicationOfferStatus = 1 THEN 1 ELSE 0 END) AS Green,
    SUM(CASE WHEN applicationOfferStatus = 3 THEN 1 ELSE 0 END) AS Red,
    SUM(CASE WHEN applicationOfferStatus = 2 THEN 1 ELSE 0 END) AS Yellow,
    COUNT(*) AS GrandTotal
FROM
    ApplicationRequisitionView
WHERE
    "applicationStatus" = '${applicationStatus.OFFERED}'
    AND "requisitionStatus" = '${requisitionStatus.ACTIVE}'
    AND "requisitionbusinessunit" = '${businessUnit.trim()}'
GROUP BY
    applicationVertical
ORDER BY
    applicationVertical;
`;
}

export function getQueryForJoinersReport(
  businessUnit: string,
  month: string,
  year: string,
) {
  return `SELECT
    candidateName AS Name,
    ARRAY_TO_STRING(ARRAY[
        application_skills_1,
        application_skills_2,
        application_skills_3,
        application_skills_4,
        application_skills_5
    ], ', ') AS Skills,
    candidateExperience AS Experience,
    TO_CHAR("dateOfJoining", 'DD-MM-YYYY') AS "dateOfJoining"
FROM
    ApplicationRequisitionView
WHERE
    EXTRACT(YEAR FROM "dateOfJoining") = ${year}
    AND EXTRACT(MONTH FROM "dateOfJoining") = ${month}
    AND "applicationStatus" = '${applicationStatus.JOINED}'
    AND "applicationbusinessunit" = '${businessUnit}'
ORDER BY "dateOfJoining";`;
}

//this is a commented out line
export function getQueryForOfferedReportWithStatus(businessUnit: string) {
  return `WITH candidate_data AS (
    SELECT
        "applicationvertical",
        "applicationbusinessunit",
        "requisitionStatus",
        "applicationStatus",
        CASE 
            WHEN "candidateexperience" BETWEEN 0 AND 3 THEN '0-3'
            WHEN "candidateexperience" BETWEEN 3 AND 5 THEN '3-5'
            WHEN "candidateexperience" BETWEEN 5 AND 7 THEN '5-7'
            WHEN "candidateexperience" BETWEEN 7 AND 10 THEN '7-10'
            WHEN "candidateexperience" BETWEEN 10 AND 15 THEN '10-15'
            WHEN "candidateexperience" BETWEEN 15 AND 20 THEN '15-20'
            WHEN "candidateexperience" BETWEEN 20 AND 25 THEN '20-25'
            ELSE 'Other'
        END AS "band",
        "candidatename" AS "Candidate Name",
        "applicationofferstatus",
        EXTRACT(YEAR FROM "dateOfJoining") || '-' || LPAD(EXTRACT(WEEK FROM "dateOfJoining")::TEXT, 2, '0') AS "dojWeek"
    FROM public.applicationrequisitionviewv2
    WHERE 
        "dateOfJoining" IS NOT NULL
        AND "dateOfJoining" >= DATE_TRUNC('week', NOW()) - INTERVAL '4 weeks'
        AND "dateOfJoining" < DATE_TRUNC('week', NOW()) + INTERVAL '8 weeks'
        AND "applicationbusinessunit" = COALESCE('${businessUnit}', "applicationbusinessunit")
        AND "requisitionStatus" = COALESCE('ACTIVE', "requisitionStatus")
        AND "applicationStatus" IN ('${applicationStatus.OFFERED}', '${applicationStatus.JOINED}', '${applicationStatus.OFFER_DECLINED}')
)
SELECT JSON_AGG(final_data) AS result
FROM (
    SELECT 
        "applicationvertical" AS "vertical",
        "band",
        JSON_OBJECT_AGG(
            "dojWeek", 
            "Candidates"
        ) AS "Weeks"
    FROM (
        SELECT 
            "applicationvertical",
            "band",
            "dojWeek",
            JSON_AGG(
                JSON_BUILD_OBJECT(
                    'name', "Candidate Name",
                    'offerStatus', "applicationofferstatus",
                    'applicationStatus', "applicationStatus"
                )
            ) AS "Candidates"
        FROM candidate_data  
        GROUP BY "applicationvertical", "band", "dojWeek"
    ) AS grouped_data
    GROUP BY "applicationvertical", "band"
) AS final_data;
`;
}

export function getTaTeamDashboard(
  businessUnit: string | null,
  email: string | null,
  startDate: string | null,
  endDate: string | null,
) {
  return `SELECT 
    COALESCE(a."owner") AS "userEmail",
    COUNT(a."applicationID") AS "applicationsCreated",
    COUNT(CASE WHEN a."applicationStatus" = '${applicationStatus.SCREEN_REJECT}' THEN 1 END) AS "${applicationStatus.SCREEN_REJECT}",
    COUNT(CASE WHEN a."applicationStatus" = '${applicationStatus.ABSCONDED}' THEN 1 END) AS "${applicationStatus.ABSCONDED}",
    COUNT(CASE WHEN a."applicationStatus" = '${applicationStatus.OFFERED}' THEN 1 END) AS "${applicationStatus.OFFERED}",
    COUNT(CASE WHEN a."applicationStatus" = '${applicationStatus.OFFER_DECLINED}' THEN 1 END) AS "${applicationStatus.OFFER_DECLINED}",
    COUNT(CASE WHEN a."applicationStatus" = '${applicationStatus.JOINED}' THEN 1 END) AS "${applicationStatus.JOINED}",
    
 COUNT(CASE WHEN a."applicationStatus" = 'B4.L1-SELECT' THEN 1 END) AS "B4.L1-SELECT",
    COUNT(CASE WHEN a."applicationStatus" = 'B3.L1-REJECT' THEN 1 END) AS "B3.L1-REJECT",
    COUNT(CASE WHEN a."applicationStatus" = 'B8.L2-SELECT' THEN 1 END) AS "B8.L2-SELECT",
    COUNT(CASE WHEN a."applicationStatus" = 'B7.L2-REJECT' THEN 1 END) AS "B7.L2-REJECT"
FROM "Applications" a
JOIN "Users" u 
    ON a."owner" = u."email" 
JOIN "Requisitions" r
    ON a."requisitionID" = r."requisitionID"  
WHERE 
    u."role" = 'HR_RECRUITER'
    AND u."isUserValid" = TRUE 
        ${businessUnit ? `AND a."businessUnit" = '${businessUnit}'` : ''}
      AND r."requisitionStatus" = 'ACTIVE'  
      ${email ? `AND u."email" ILIKE '%${email}%'` : ''}
       ${startDate ? `AND a."createdAt" >= TIMESTAMP '${startDate} 00:00:00'` : ''}
      ${endDate ? `AND a."createdAt" <= TIMESTAMP '${endDate} 23:59:59.999'` : ''}

GROUP BY "userEmail"
ORDER BY "userEmail";`;
}

export const SCREENING_QUESTION_EMAIL_SUBJECT = 'Screening Questionnaire';

export const VLSI_VERTICALS = {
  DV: 'DV',
  RTL: 'RTL',
  PD: 'PD',
  DFT: 'DFT',
  STA: 'STA',
  Default: 'Default',
  'PD Layout': 'PD Layout',
  'Analog Ckt': 'Analog Ckt',
  'Analog Layout': 'Analog Layout',
};

export const VIEW_CTC = 'VIEW_CTC';

/**
 * Merges two sets of results: regular results and technical hold results.
 * The merging is done based on a key derived from the business unit and the row data.
 * @param {any[]} results - The regular results to merge.
 * @param {any[]} technicalHoldResults - The technical hold results to merge.
 * @param {string} businessUnit - The business unit to determine the key structure.
 * @returns {any[]} - The merged results.
 */
export function mergeResults(
  results: any[],
  technicalHoldResults: any[],
  businessUnit: string,
) {
  const useClientInKey = businessUnit !== 'VLSI';

  const getKey = (row: Record<string, any>) =>
    useClientInKey ? `${row.Client}||${row.Title}` : row.Title;

  const mergedMap = new Map<string, any>();

  // Step 1: Add all regular results
  results.forEach((result) => {
    const key = getKey(result);

    const statusSummary = result.StatusSummary || {};
    const rowTotal = Object.values(statusSummary).reduce(
      (sum: number, val: any) => {
        return sum + (parseInt(val.count, 10) || 0);
      },
      0,
    );

    mergedMap.set(key, {
      ...result,
      StatusSummary: { ...statusSummary },
      Row_totals: rowTotal,
    });
  });

  // Step 2: Merge technical hold results
  technicalHoldResults.forEach((th) => {
    const key = getKey(th);
    const thStatusSummary = th.StatusSummary?.['C1.TECHNICAL_HOLD'] || {
      count: 0,
      details: [],
    };
    const thCount = parseInt(thStatusSummary.count, 10) || 0;

    if (mergedMap.has(key)) {
      const existing = mergedMap.get(key);

      // Add to StatusSummary
      existing.StatusSummary['C1.TECHNICAL_HOLD'] = {
        count: thCount,
        details: thStatusSummary.details,
      };

      // Add separate field (optional, for backward compatibility)
      // existing['C1.TECHNICAL_HOLD'] = thCount.toString();

      // Update Row_totals
      existing.Row_totals = parseInt(existing.Row_totals, 10) + thCount;

      mergedMap.set(key, existing);
    } else {
      const newRow: Record<string, any> = {
        Title: th.Title,
        StatusSummary: {
          'C1.TECHNICAL_HOLD': {
            count: thCount,
            details: thStatusSummary.details,
          },
        },
        'C1.TECHNICAL_HOLD': thCount.toString(),
        Row_totals: thCount,
      };

      if (useClientInKey) {
        newRow.Client = th.Client;
      }

      mergedMap.set(key, newRow);
    }
  });

  return Array.from(mergedMap.values());
}
