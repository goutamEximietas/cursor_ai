import { Router, Request, Response, NextFunction } from 'express';
import { IBusinessUnit } from '../database/models/BusinessUnit.models';
import { ILocation } from '../database/models/Location.models';
import auth from './middleware/auth.middleware';
const { Skills, JobDetails, BusinessUnit, Location, User } = require('../database/modelDefinitions')
import UserService from '../services/User.service';
import ClientService from '../services/Client.service';
import SkillService from '../services/Skill.service';
import { Op } from 'sequelize';
import { skillSchema } from '../validations/skills.validations';
import TagService from '../services/Tags.service';
import SourceService from '../services/Source.service';
import { sourceSchema } from '../validations/source.validations';


function masterRoutes() {
    const router = Router();
    const userService = new UserService();
    const clientService = new ClientService();
    const skillService = new SkillService();
    const tagService = new TagService();
    const sourceService = new SourceService();

    router.get('/skills', async (req: Request, res: Response,next:NextFunction) => {
        try {
            const {searchQuery} = req?.query??{searchQuery:""};
            if(searchQuery){
                const response = await skillService.getSkillsBySearchQuery(searchQuery as string);
                const skillData = response?.map((skillIndex:any) => skillIndex?.skill)

                res.status(200).json({
                    success: true,
                    message: "Skills fetched successfully",
                    skills: skillData
                });
            }
            else{
                const skills = await Skills.findAll() as any[];
                const skillData = skills?.map((skillIndex) => skillIndex?.skill)
                res.status(200).json({
                    success: true,
                    message: "Skills fetched successfully",
                    skills: skillData
                });
            }

        } catch (error) {
            next(error)
        }
    });

    router.post('/skills',auth,async (req: Request,res: Response,next: NextFunction)=>{
        try{
            const { error, value } = skillSchema.validate(req?.body); //joi validations for userInput
            if (error) {
              const errorData = error.details.map((detail) => detail.message);
              return res.error(
                'The request body is invalid or missing required fields',
                errorData,
                'M-POST-1',
                400,
              );
            }
            // console.log(value)
            const {skills} = value??{skills:[]}
            const response = await skillService.bulkCreate(skills);
            return res.success("Skills added successfully",response)
        }catch(error){
            next(error);
        }
    })


    router.get('/jobDetails', async (req: Request, res: Response) => {
        try {
            const {searchQuery} = req?.query??{searchQuery:""};
            if(searchQuery){
                const response =  await JobDetails.findAll({where:{
                    designation: { [Op.iLike]: `%${searchQuery}%` },
                  }});
                res.status(200).json({
                    success: true,
                    message: "Job Details fetched successfully",
                    jobDetails:response
                });
            }
            else{
                const jobDetails = await JobDetails.findAll();
                res.status(200).json({
                    success: true,
                    message: "Job Details fetched successfully",
                    jobDetails
                });
        }
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.get('/businessUnits', async (req: Request, res: Response) => {
        try {
            const {searchQuery} = req?.query??{searchQuery:""};
            if(searchQuery){
                const response =  await BusinessUnit.findAll({where:{
                    businessUnit: { [Op.iLike]: `%${searchQuery}%` },
                  }});
                  const businessUnitData = response.map((businessUnitIndex:any) => businessUnitIndex.businessUnit);

                res.status(200).json({
                    success: true,
                    message: "Business Units fetched successfully",
                    data: businessUnitData
                });
            }
            else{
                const businessUnits = await BusinessUnit.findAll() as IBusinessUnit[];
                const businessUnitData = businessUnits.map((businessUnitIndex) => businessUnitIndex.businessUnit);
                res.status(200).json({
                    success: true,
                    message: "Business Units fetched successfully",
                    data: businessUnitData
                });
            }
        } catch (error) {
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.get('/locations', async (req: Request, res: Response) => {
        try {
            const {searchQuery} = req?.query??{searchQuery:""};
            if(searchQuery){
                const response =  await Location.findAll({where:{
                    location: { [Op.iLike]: `%${searchQuery}%` },
                  }});
                  const locationData = response.map((locationIndex:any) => locationIndex.location);

                  return res.status(200).json({
                    success: true,
                    message: "Locations fetched successfully",
                    data: locationData
                });
            }
            else{
                const locations = await Location.findAll() as unknown as ILocation[];
                const locationData = locations.map((locationIndex) => locationIndex.location);
                return res.status(200).json({
                    success: true,
                    message: "Locations fetched successfully",
                    data: locationData
                });
            }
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
            // console.log({ users })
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
        try{
            const role: string = req?.params?.role ?? "";
            const {searchQuery} = req?.query??{searchQuery:""};
            if(searchQuery){
                const response =  await User.findAll({
                    where: {
                        [Op.and]: [
                            { role: role },
                            { email: {
                                [Op.iLike]: `%${searchQuery}%`
                                }
                            },
                        ]
                    },
                    attributes: ['name', 'email']
                });
                // console.log({response})
                return res.status(200).json({
                    success: true,
                    message: "Users fetched successfully",
                    data: response
                });

            }
            else{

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
            }
        } catch (error) {
            console.log({error})
            res.status(500).json({ error: 'Internal Server Error' });
        }
    });

    router.get('/buDetails', auth, async (req: Request, res: Response, next: NextFunction) => { //to get the name,email and businessunits of BU_OWNER
        try {
            const buDetails = await userService.getAllBusinessUnitDetails();
            // console.log(buDetails)
            return res.success("Business Unit details fetched successfully", buDetails)
        } catch (error) {
            next(error)
        }
    })

    router.get('/clientDetails', auth, async (req: Request, res: Response, next: NextFunction) => { //to get all the clients and projects
        try {
            const {searchQuery} = req?.query??{searchQuery:""};
            if(searchQuery){
                const response = await clientService.getAllClientsAndProjectsWithSearchQuery(searchQuery as string)

                return res.success("Client details fetched successfully", response)

            }
            else{
                const clientDetails = await clientService.getAllClientsAndProjects();
                return res.success("Client details fetched successfully", clientDetails)
            }
        } catch (error) {
            next(error)
        }
    })

    router.get('/tags',auth,async (req: Request, res: Response, next: NextFunction) => {
          //to get all the tags
          try {
            const { searchQuery } = req?.query ?? { searchQuery: '' };
            if (searchQuery) {
                const allTags = await tagService.readAllTagsWithSearchQuery(searchQuery as string);
                return res.success('Tags fetched successfully', allTags);
            } else {
              const allTags = await tagService.readAllTags();
              return res.success('Tags fetched successfully', allTags);
            }
          } catch (error) {
            next(error);
          }
        },
      );

      router.get('/sources',auth,async (req: Request, res: Response, next: NextFunction) => {
        //to get all the sources
        try {
          const { searchQuery } = req?.query ?? { searchQuery: '' };
          if (searchQuery) {
              const allSources = await sourceService.getSourceWithSearchQuery(searchQuery as string);
              return res.success('Sources fetched successfully', allSources);
          } else {
            const allSources = await sourceService.getAllSources();
            return res.success('Sources fetched successfully', allSources);
          }
        } catch (error) {
          next(error);
        }
      },
    );
    router.post('/source',auth,async (req: Request,res: Response,next: NextFunction)=>{
        try{
            const { error, value } = sourceSchema.validate(req?.body); //joi validations for userInput
            if (error) {
              const errorData = error.details.map((detail) => detail.message);
              return res.error(
                'The request body is invalid or missing required fields',
                errorData,
                'M-POST-2',
                400,
              );
            }
            // console.log(value)
            const {source} = value??{source:""}
            const response = await sourceService.create(source);
            return res.success("Source added successfully",response)
        }catch(error){
            next(error);
        }
    })

    return router;


}

export default masterRoutes;
