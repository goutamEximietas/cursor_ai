import { NextFunction, Request, Response, Router } from "express";
import auth from './middleware/auth.middleware';
import adminService from "../services/admin.service";
import { UserAttributes } from "../database/models/User.models";
import { IBusinessUnit } from "../database/models/BusinessUnit.models";
import { newUserSchema, newBusinessUnitSchema } from "../validations/admin.validation";

function adminRoutes() {
    const router = Router();
    const service = new adminService();

    router.post('/newUser',
        auth,
        async( req: Request, res: Response, next: NextFunction) => {
            try {
                const {
                    email,
                    name,
                    role,
                    isUserValid
                } = req.body;
                const schemaValidation = newUserSchema?.validate(req.body);
                if(schemaValidation?.error) {
                    const errorData = schemaValidation?.error.details.map(
                        (details) => details.message,
                    );
                    return res.error(
                        'Invalid Input or missing required fields',
                        errorData,
                        'IN-PO-1',
                        400,
                    )
                }
                const newUser: UserAttributes = {
                    email,
                    name,
                    role,
                    isUserValid
                }
                const response = await service.createNewUser(newUser);
                if (!response) {
                    return res.error(
                      'Error while creating new User',
                      null,
                      'AD-PO-2',
                      500,
                    );
                  }
                  return res.success(
                    'User created Successfully',
                    response,
                    200,
                  );
            } catch (error) {
                next(error);
            }
        }
    );
    router.post('/addBusinessUnit',
        auth,
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                const {
                    businessUnit,
                    email
                } = req.body;
                const schemaValidation = newBusinessUnitSchema?.validate(req.body);
                if(schemaValidation?.error) {
                    const errorData = schemaValidation?.error.details.map(
                        (details) => details.message,
                    );
                    return res.error(
                        'Invalid Input or missing required fields',
                        errorData,
                        'IN-PO-3',
                        400,
                    )
                }
                const newBu: IBusinessUnit = {
                    businessUnit,
                    email
                }
                const response = await service.createNewBusinessUnit(newBu);
                if (!response) {
                    return res.error(
                      'Error while creating new Business Unit',
                      null,
                      'AD-PO-4',
                      500,
                    );
                  }
                  return res.success(
                    'BusinessUnit created Successfully',
                    response,
                    200,
                  );
            } catch (error) {
                next(error);
            }
        }
    )
    return router;
}

export default adminRoutes;