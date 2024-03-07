import { JobDetails } from '../database/models/JobDetails.models';
import { Skills } from '../database/models/Skills.models';
import { Router, Request, Response } from 'express';
import { BusinessUnit,IBusinessUnit } from '../database/models/BusinessUnit.models';
import { ILocation, Location } from '../database/models/Location.models';
import { User } from '../database/models/User.models';
// import { roles } from '../utils/constants.utils';

function masterRoutes(){
    const router = Router();

    router.get('/skills', async (req: Request, res: Response) => {
        try {
            const skills  = await Skills.findAll() as any[];
            const skillData = skills.map((skillIndex)=>skillIndex.skill)
            res.status(200).json({
                success:true,
                message:"Skills fetched succesfuly",
                skills:skillData
            });

        } catch (error) {
            console.error('Error fetching skills:', error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });


    router.get('/jobDetails', async (req: Request, res: Response) => {
        try {
            const jobDetails = await JobDetails.findAll();
            res.status(200).json({
                success:true,
                message:"Job Details fetched succesfuly",
                jobDetails
            });
        } catch (error) {
            console.error('Error fetching job details:', error);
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
            console.error('Error fetching business units:', error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.get('/locations',async (req: Request, res: Response)=>{
        try{
            const locations= await Location.findAll() as unknown as ILocation[];
            const locationData = locations.map((locationIndex)=> locationIndex.location);
            return res.status(200).json({
                success: true,
                message: "Locations fetched successfully",
                data: locationData
            });
        }catch(error){
            console.error('Error fetching locations', error);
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
            console.error('Error fetching users:', error);
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    
    return router;


}

export default masterRoutes;
