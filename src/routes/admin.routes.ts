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
import RequisitionService from '../services/Requisition.service';
const { sequelize } = require('../../models/index');
function adminRoutes() {
  const router = Router();
  const service = new adminService();
  const userService = new UserService();
  const requisitionService = new RequisitionService();

  router.post(
    '/newUser',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction();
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
          await transaction.rollback();
          return res.error('Unauthorized access', null, 'AD-PO-1', 400);
        }
        const schemaValidation = newUserSchema?.validate(req.body);
        if (schemaValidation?.error) {
          const errorData = schemaValidation?.error.details.map(
            (details) => details.message,
          );
          await transaction.rollback();
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AD-PO-2',
            400,
          );
        }
        let allUserEmails = await userService.getAllUserEmails();
        allUserEmails = new Set(allUserEmails);
        let hasExistingRole = false;
        // let userDetails = { role: '' };
        if (allUserEmails.has(email)) {
          hasExistingRole = true;
          const { role } = await userService.getRoleByEmail(email);
          userDetails.role = role as string;
        }
        if (allUserEmails.has(email) && hasExistingRole) {
          if (![roles.PANELIST].includes(userDetails.role)) {
            await transaction.rollback();
            return res.error(
              'Email already exists with a different role contact admin',
              null,
              'AD-PO-3',
              400,
            );
          }
        }
        const newUser: UserAttributes = {
          email,
          name,
          role,
          isUserValid,
          createdBy: loggedInUser,
        };
        if (role === roles.BU_OWNER) {
          const isExistingBusinessUnit =
            await requisitionService.getBusinessUnitEmail(department);
          if (isExistingBusinessUnit && isExistingBusinessUnit.length !== 0) {
            const updateBusinessUnitOwnerResponse =
              requisitionService.addNewOwnerToExistingBusinessUnit(
                department,
                email,
                transaction,
              );
            if (!updateBusinessUnitOwnerResponse) {
              await transaction.rollback();
              return res.error(
                'Error while updating existing BU',
                null,
                'AD-PO-4',
                500,
              );
            }
          } else {
            const newBU: IBusinessUnit = {
              businessUnit: department,
              email: [email],
            };
            const buResponse = await service.createNewBusinessUnit(
              newBU,
              transaction,
            );
            if (!buResponse) {
              await transaction.rollback();
              return res.error(
                'Error while creating new BU',
                null,
                'AD-PO-5',
                500,
              );
            }
          }
        }
        const response = await service.createNewUser(newUser, transaction);

        if (!response) {
          await transaction.rollback();
          return res.error(
            'Error while creating new User',
            null,
            'AD-PO-6',
            500,
          );
        }
        await transaction.commit();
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
  return router;
}

export default adminRoutes;
