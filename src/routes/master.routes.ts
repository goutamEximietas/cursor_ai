// import { JobDetails } from '../database/models/JobDetails.models';
// import { Skills } from '../database/models/Skills.models';
import { Router, Request, Response, NextFunction } from 'express';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import { ILocation } from '../database/models/Location.models';
import auth from './middleware/auth.middleware';
// const Location = require("../database/models/location")
// const JobDetails = require("../database/models/jobdetails")
// const BusinessUnit = require("../database/models/businessunit")
const { Skills, JobDetails, BusinessUnit, Location, User } = require('../database/modelDefinitions')
import UserService from '../services/User.service';
import ClientService from '../services/Client.service';
import { cli } from 'winston/lib/winston/config';
import { Op } from 'sequelize';


function masterRoutes() {
    const router = Router();
    const userService = new UserService();
    const clientService = new ClientService();
    router.get('/skills', async (req: Request, res: Response, next: NextFunction) => {
        try {
            const skills = await Skills.findAll() as any[];
            const skillData = skills.map((skillIndex) => skillIndex.skill)
            res.status(200).json({
                success: true,
                message: "Skills fetched successfully",
                skills: skillData
            });

        } catch (error) {
            next(error)
        }
    });


    router.get('/jobDetails', async (req: Request, res: Response) => {
        try {
            const jobDetails = await JobDetails.findAll();
            res.status(200).json({
                success: true,
                message: "Job Details fetched successfully",
                jobDetails
            });
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.get('/businessUnits', async (req: Request, res: Response) => {
        try {
            const businessUnits = await BusinessUnit.findAll() as IBusinessUnit[];
            const businessUnitData = businessUnits.map((businessUnitIndex) => businessUnitIndex.businessUnit);
            res.status(200).json({
                success: true,
                message: "Business Units fetched successfully",
                data: businessUnitData
            });
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.get('/locations', async (req: Request, res: Response) => {
        try {
            const locations = await Location.findAll() as unknown as ILocation[];
            const locationData = locations.map((locationIndex) => locationIndex.location);
            return res.status(200).json({
                success: true,
                message: "Locations fetched successfully",
                data: locationData
            });
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.get('/users', async (req: Request, res: Response) => {
        const rolesParam: string = req?.query?.roles as string ?? "";
        const roles: string[] = rolesParam?.split(',');

        try {
            const users = await User.findAll({
                where: {
                    role: {
                        [Op.in]: roles
                    }
                },
                attributes: ['name', 'email']
            });
            console.log({ users })
            if (users.length === 0) {
                return res.status(200).json({
                    success: true,
                    message: "No users found with the specified roles",
                    data: []
                });
            }

            return res.status(200).json({
                success: true,
                data: users
            });
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.get('/users/:role', async (req: Request, res: Response) => { //get user email and name for a given role
        const role: string = req?.params?.role ?? "";
        try {
            const users = await User.findAll({
                where: {
                    role: role
                },
                attributes: ['name', 'email']
            });

            if (users.length === 0) {
                return res.status(200).json({
                    success: true,
                    message: "No users found with the specified role",
                    data: []
                });
            }

            return res.status(200).json({
                success: true,
                message: "Users fetched successfully",
                data: users
            });
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.get('/buDetails', auth, async (req: Request, res: Response, next: NextFunction) => { //to get the name,email and businessunits of BU_OWNER
        try {
            const buDetails = await userService.getAllBusinessUnitDetails();
            // console.log(buDetails)
            return res.success("Business Unit details fetched succesfully", buDetails)
        } catch (error) {
            next(error)
        }
    })

    router.get('/clientDetails', auth, async (req: Request, res: Response, next: NextFunction) => { //to get all the clients and projects
        try {
            const clientDetails = await clientService.getAllClientsAndProjects();
            return res.success("Client details fetched successfully", clientDetails)
        } catch (error) {
            next(error)
        }
    })

    return router;


}

export default masterRoutes;
