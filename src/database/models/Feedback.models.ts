import { feedbackStatus } from '../../utils/constants.utils';

interface skillAttributes {
  skillName: string;
  score: number;
}
export interface FeedbackAttributes {
  feedbackID?: number;
  interviewID?: number;
  applicationID?: number;
  roundName?: string;
  roundNumber?: number;
  feedback?: {
    questionAsked?: string;
    answers?: string;
    skillScores: skillAttributes;
  };
  overallRemarks?: string;
  feedbackStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt?: string;
  createdBy?: string;
  updatedBy?: string | null;
  submittedBy?: string;
  isFeedbackValid?: boolean;
  feedbacks?: Array<Record<string, any>>;
  skillScores?: Array<Record<string, any>>;
}

export const feedbackStatusAttributes = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};
