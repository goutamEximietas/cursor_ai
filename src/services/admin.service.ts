import UserRepository from "../database/repositories/UserRepository";
import { UserAttributes } from "../database/models/User.models";
import { roles } from "../utils/constants.utils";
import { IBusinessUnit } from "../database/models/BusinessUnit.models";

class adminService {
    private repository: UserRepository = new UserRepository();

    //methods
    public async createNewUser(entity: UserAttributes):Promise<UserAttributes | undefined> {
        const userDetails: UserAttributes = {
            email: entity.email,
            name: entity.name,
            role: entity.role,
            isUserValid: entity.isUserValid
        }
        const newUser = await this.repository.createNewUser(userDetails);
        if(newUser) {
            return newUser
        }else{
            return undefined
        }
    }

    public async createNewBusinessUnit(entity: IBusinessUnit): Promise<IBusinessUnit | undefined> {
        const newBU: IBusinessUnit = {
            businessUnit: entity.businessUnit,
            email: entity.email
        }
        const newBusinessUnit = await this.repository.createNewBusinessUnit(newBU);
        if(newBusinessUnit) {
            return newBusinessUnit;
        }else {
            return undefined;
        }
    }
}


export default adminService;