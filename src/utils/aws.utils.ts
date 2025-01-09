import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { envConfiguration } from '../configs/env.config';
import { v4 as uuidV4 } from 'uuid';
const awsBucketName = envConfiguration?.AWS_BUCKET_NAME ?? '';
const s3Client = new S3Client({ region: 'us-east-1' });

export async function createPresignedURL(expiresIn = 3600) {
  try {
    const params = {
      Bucket: awsBucketName,
      Key: `resume/${uuidV4()}-${Date.now()}-candidate`,
    };
    try {
      const command = new PutObjectCommand(params);
      const url = await getSignedUrl(s3Client, command, {
        expiresIn,
      });
      return {
        success: true,
        message:
          'Successfully created pre-signed upload url, use this link to upload your file to our server within 15 minutes.',
        data: { preSignedUrl: url, Key: params.Key },
      };
    } catch (error: any) {
      return {
        success: false,
        message: error?.message ?? 'Failed to create pre-signed upload url.',
        data: error,
      };
    }
  } catch (error: any) {
    return {
      success: false,
      message: 'Uncaught error at server',
      data: error,
    };
  }
}

export async function getS3DocumentURL({
  Key,
  bucketName = awsBucketName,
  Expires = 60 * 10,
}: {
  Key: string;
  bucketName?: string;
  Expires?: number;
}) {
  try {
    const urlParams = {
      Bucket: bucketName,
      Key,
    };
    const command = new GetObjectCommand(urlParams);
    const getS3DocumentURL = await getSignedUrl(s3Client, command, {
      expiresIn: Expires,
    });
    return {
      success: true,
      message: 'Found URL successfully',
      data: getS3DocumentURL,
    };
  } catch (err) {
    return {
      success: false,
      message: 'Something went wrong',
      data: null,
    };
  }
}
export async function createPresignedURLForRequisition(expiresIn = 3600) {
  try {
    const params = {
      Bucket: awsBucketName,
      Key: `jobDescription/${uuidV4()}-${Date.now()}-requisition`,
    };
    try {
      const command = new PutObjectCommand(params);
      const url = await getSignedUrl(s3Client, command, {
        expiresIn,
      });
      return {
        success: true,
        message:
          'Successfully created pre-signed upload url, use this link to upload your file to our server within 15 minutes.',
        data: { preSignedUrl: url, Key: params.Key },
      };
    } catch (error: any) {
      return {
        success: false,
        message: error?.message ?? 'Failed to create pre-signed upload url.',
        data: error,
      };
    }
  } catch (error: any) {
    return {
      success: false,
      message: 'Uncaught error at server',
      data: error,
    };
  }
}
export async function createPresignedUrlForSupport(expiresIn = 3600) {
  try {
    const params = {
      Bucket: awsBucketName,
      Key: `support/${uuidV4()}-${Date.now()}`,
    };
    try {
      const command = new PutObjectCommand(params);
      const url = await getSignedUrl(s3Client, command, {
        expiresIn,
      });
      return {
        success: true,
        message:
          'Successfully created pre-signed upload url, use this link to upload your file to our server within 15 minutes.',
        data: { preSignedUrl: url, Key: params.Key },
      };
    } catch (error: any) {
      return {
        success: false,
        message: error?.message ?? 'Failed to create pre-signed upload url.',
        data: error,
      };
    }
  } catch (error: any) {
    return {
      success: false,
      message: 'Uncaught error at server',
      data: error,
    };
  }
}
export async function createPresignedUrlForActiveReqsBackup(expiresIn = 3600) {
  try {
    const params = {
      Bucket: awsBucketName,
      Key: `backupReports/${uuidV4()}-${Date.now()}.xlsx`,
      ContentType:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    };
    try {
      const command = new PutObjectCommand(params);
      const url = await getSignedUrl(s3Client, command, {
        expiresIn,
      });
      return {
        success: true,
        message:
          'Successfully created pre-signed upload url, use this link to upload your file to our server within 15 minutes.',
        data: { preSignedUrl: url, Key: params.Key },
      };
    } catch (error: any) {
      return {
        success: false,
        message: error?.message ?? 'Failed to create pre-signed upload url.',
        data: error,
      };
    }
  } catch (error: any) {
    return {
      success: false,
      message: 'Uncaught error at server',
      data: error,
    };
  }
}

export async function uploadFileToCloud({
  body,
  contentType,
}: {
  body: string;
  contentType: string;
}) {
  try {
    const params = {
      Bucket: awsBucketName,
      Key: `feedbackDownload/${uuidV4()}-${Date.now()}`,
      Body: body,
      ContentType: contentType,
    };
    try {
      const command = new PutObjectCommand(params);
      const response = await s3Client.send(command);
      if (response.$metadata.httpStatusCode !== 200) {
        return {
          success: false,
          message: 'Failed to upload file to cloud',
          data: response,
        };
      }
      return {
        success: true,
        message: 'Successfully uploaded file to cloud',
        data: { Key: params.Key },
      };
    } catch (error: any) {
      return {
        success: false,
        message: error?.message ?? 'Failed to create pre-signed upload url.',
        data: error,
      };
    }
  } catch (error: any) {
    return {
      success: false,
      message: 'Uncaught error at server',
      data: error,
    };
  }
}
