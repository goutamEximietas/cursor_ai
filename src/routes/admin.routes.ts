import { NextFunction, Request, Response, Router } from 'express';
import auth from './middleware/auth.middleware';
import { ADMIN_USER_EMAIL, roles } from '../utils/constants.utils';
import adminService from '../services/admin.service';
import { UserAttributes } from '../database/models/User.models';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import {
  newUserSchema,
  newBusinessUnitSchema,
} from '../validations/admin.validation';
import UserService from '../services/User.service';

function adminRoutes() {
  const router = Router();
  const service = new adminService();
  const userService = new UserService();

  router.post(
    '/newUser',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const {
          email,
          name,
          role,
          isUserValid = true,
          department = '',
        } = req.body;

        const user: any = req?.user ?? '';
        const loggedInUser = user?.email ?? ADMIN_USER_EMAIL;
        const loggedInUserRole = user?.role ?? '';
        if (
          ![roles.BU_OWNER, roles.HEAD_HR, roles.FINANCE, roles.ADMIN].includes(
            loggedInUserRole,
          )
        ) {
          return res.error('Unauthorized access', null, 'AD-PO-1', 400);
        }
        const schemaValidation = newUserSchema?.validate(req.body);
        if (schemaValidation?.error) {
          const errorData = schemaValidation?.error.details.map(
            (details) => details.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AD-PO-2',
            400,
          );
        }
        let allUserEmails = await userService.getAllUserEmails();
        allUserEmails = new Set(allUserEmails);
        if (allUserEmails.has(email)) {
          return res.error('Email already Exists', null, 'AD-PO-3', 400);
        }
        const newUser: UserAttributes = {
          email,
          name,
          role,
          isUserValid,
          createdBy: loggedInUser,
        };
        if (role === roles.BU_OWNER) {
          const newBU: IBusinessUnit = {
            businessUnit: department,
            email,
          };
          const buResponse = await service.createNewBusinessUnit(newBU);
          if (!buResponse) {
            return res.error(
              'Error while creating new BU',
              null,
              'AD-PO-4',
              500,
            );
          }
        }
        const response = await service.createNewUser(newUser);

        if (!response) {
          return res.error(
            'Error while creating new User',
            null,
            'AD-PO-5',
            500,
          );
        }
        return res.success('User created Successfully', response, 200);
      } catch (error) {
        next(error);
      }
    },
  );
  router.get(
    '/:email/exists',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { email } = req.params;
        let allUserEmails = await userService.getAllUserEmails();
        allUserEmails = new Set(allUserEmails);
        if (!allUserEmails.has(email)) {
          return res.error(
            'Email does not exists',
            {
              status: false,
            },
            'AD-PO-5',
            500,
          );
        }
        return res.success(
          'Email already exists',
          {
            status: true,
          },
          200,
        );
      } catch (error) {
        next(error);
      }
    },
  );
  router.post(
    '/addBusinessUnit',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { businessUnit, email } = req.body;
        const schemaValidation = newBusinessUnitSchema?.validate(req.body);
        if (schemaValidation?.error) {
          const errorData = schemaValidation?.error.details.map(
            (details) => details.message,
          );
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'IN-PO-5',
            400,
          );
        }
        const newBu: IBusinessUnit = {
          businessUnit,
          email,
        };
        const response = await service.createNewBusinessUnit(newBu);
        if (!response) {
          return res.error(
            'Error while creating new Business Unit',
            null,
            'AD-PO-6',
            500,
          );
        }
        return res.success('BusinessUnit created Successfully', response, 200);
      } catch (error) {
        next(error);
      }
    },
  );
  return router;
}

export default adminRoutes;
