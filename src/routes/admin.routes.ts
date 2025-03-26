import { NextFunction, Request, Response, Router } from 'express';
import auth from './middleware/auth.middleware';
import { ADMIN_USER_EMAIL, roles } from '../utils/constants.utils';
import adminService from '../services/admin.service';
import { UserAttributes } from '../database/models/User.models';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import {
  newUserSchema,
  newBusinessUnitSchema,
  removeUserSchema,
} from '../validations/admin.validation';
import UserService from '../services/User.service';
import RequisitionService from '../services/Requisition.service';
import user from './users.routes';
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
        if (![roles.HEAD_HR, roles.ADMIN].includes(loggedInUserRole)) {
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
        let userDetails = { role: '' };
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
        if (role === roles.BU_TA_HEAD) {
          const isExistingBusinessUnit =
            await requisitionService.getBusinessUnitByTaHeads(department);
          if (isExistingBusinessUnit) {
            const updateBusinessUnitOwnerResponse =
              requisitionService.addNewTaHeadToExistingBusinessUnit(
                department,
                email,
                transaction,
              );
            if (!updateBusinessUnitOwnerResponse) {
              await transaction.rollback();
              return res.error(
                'Error while updating existing BU',
                null,
                'AD-PO-6',
                500,
              );
            }
          } else {
            const newBU: IBusinessUnit = {
              businessUnit: department,
              taHeads: [email],
            };
            const buResponse = await service.createNewBusinessUnitForTaHeads(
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

  router.post(
    '/removeUser',
    auth,
    async (req: Request, res: Response, next: NextFunction) => {
      const transaction = await sequelize.transaction();
      try {
        const { role: roleOfRequestedUser, email: emailOfRequestedUser } = (
          req as any
        )?.user ?? {
          role: '',
          email: '',
        };
        if (![roles.ADMIN, roles.HEAD_HR].includes(roleOfRequestedUser)) {
          await transaction.rollback();
          return res.error('Unauthorized access', null, 'AD-RU-1', 400);
        }
        const schemaValidation = removeUserSchema?.validate(req.body);
        if (schemaValidation?.error) {
          const errorData = schemaValidation?.error.details.map(
            (details) => details.message,
          );

          await transaction.rollback();
          return res.error(
            'Invalid Input or missing required fields',
            errorData,
            'AD-RU-2',
            400,
          );
        }
        const { email, replacementEmail } = schemaValidation.value ?? {
          email: '',
          replacementEmail: '',
        };

        const userDetails = await userService.readUser(email);
        if (!userDetails) {
          await transaction.rollback();
          return res.error(
            'User with this email does not exists',
            null,
            'AD-RU-3',
            400,
          );
        }
        if (userDetails.isUserValid === false) {
          await transaction.rollback();
          return res.error(
            `User with this email does not exist`,
            null,
            'AD-RU-7',
            400,
          );
        }
        if (userDetails.email === emailOfRequestedUser) {
          await transaction.rollback();
          return res.error('You cannot remove yourself', null, 'AD-RU-4', 400);
        }
        //finally update the isUserValid to false and stop email notifications after the switch block
        switch (userDetails.role) {
          case roles.BU_OWNER:
            const businessUnitDetails = JSON.parse(
              JSON.stringify(
                await requisitionService.getBusinessUnits(userDetails.email),
              ),
            );
            const businessUnits = businessUnitDetails.map(
              (bu: any) => bu.businessUnit,
            );
            if (businessUnits.length > 0) {
              await userService.removeBuOwnerFromBusinessUnits(
                businessUnits,
                userDetails.email,
                transaction,
                emailOfRequestedUser,
              );
            }
            await userService.removeUser(email, transaction);
            break;

          case roles.HIRING_MANAGER:
            if (!replacementEmail) {
              await transaction.rollback();
              return res.error(
                'Replacement Email is required for Hiring Manager',
                null,
                'AD-RU-5',
                400,
              );
            }
            if (replacementEmail === userDetails.email) {
              await transaction.rollback();
              return res.error(
                'Replacement Email cannot be same as Hiring Manager Email',
                null,
                'AD-RU-6',
                400,
              );
            }
            const requisitions =
              await requisitionService.getAllRequisitionsByHiringManager(
                userDetails.email,
              );
            if (requisitions.length > 0) {
              await requisitionService.replaceHiringManagerInRequisitions({
                requisitions,
                email: userDetails.email,
                replacementEmail,
                transaction,
              });
            }
            await userService.removeUser(email, transaction);
            break;

          case roles.BU_TA_HEAD:
            const allBusinessUnitsOfTaHead = JSON.parse(
              JSON.stringify(
                await requisitionService.getBusinessUnitsForTaHead(
                  userDetails.email,
                ),
              ),
            );
            const businessUnitsOfTaHead = allBusinessUnitsOfTaHead.map(
              (bu: any) => bu.businessUnit,
            );
            if (businessUnitsOfTaHead.length > 0) {
              await userService.removeTaHeadFromBusinessUnits(
                businessUnitsOfTaHead,
                userDetails.email,
                transaction,
                emailOfRequestedUser,
              );
            }
            await userService.removeUser(email, transaction);
            break;

          case roles.HR_OPS:
            //change the isUserValid to false and isEmailNotificationRequired to false
            await userService.removeUser(email, transaction);

            break;

          case roles.REPORT_VIEWER:
            //change the isUserValid to false and isEmailNotificationRequired to false
            await userService.removeUser(email, transaction);

            break;
          default:
            throw Error('Role not found');
        }

        await transaction.commit();
        return res.success('User removed Successfully', null, 200);
      } catch (error) {
        await transaction.rollback();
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
