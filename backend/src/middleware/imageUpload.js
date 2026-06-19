import multer from 'multer';
import multerS3 from 'multer-s3';
import { S3Client } from '@aws-sdk/client-s3';
import { v4 as uuidv4 } from 'uuid';

const s3 = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
});

export const upload = multer({
    storage: multerS3({
        s3,
        bucket: process.env.S3_BUCKET_NAME,
        contentType: multerS3.AUTO_CONTENT_TYPE,
        key: (req, file, cb) => {
            const ext = file.originalname.split('.').pop();
            // 요청 URL 경로에 따라 저장할 폴더 구분 (routes/ 또는 profiles/)
            const folder = req.baseUrl.includes('route') ? 'routes' : 'profiles';
            cb(null, `${folder}/${uuidv4()}.${ext}`);
        },
    }),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB 제한
});

export const uploadProfileImage = multer({
    storage: multerS3({
        s3,
        bucket: process.env.S3_BUCKET_NAME,
        contentType: multerS3.AUTO_CONTENT_TYPE,
        key: (_req, file, cb) => {
            const ext = file.originalname.split('.').pop();
            cb(null, `profiles/${uuidv4()}.${ext}`);
        },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
});