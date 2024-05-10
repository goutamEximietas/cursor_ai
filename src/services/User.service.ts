import UserRepository from '../database/repositories/UserRepository';
import { UserAttributes } from '../database/models/User.models';
class UserService {
  private repository: UserRepository = new UserRepository();

 // methods
  public createUser(entity: UserAttributes): Promise<UserAttributes | undefined> {
    return this.repository.create(entity);
  }
  public readUser(email:string) {
    return this.repository.readById(email);
  }
  public updateUser(user:UserAttributes){
    return this.repository.update(user);
  }
  public getAllBusinessUnitDetails(){
    return this.repository.getAllBusinessUnitDetails();
  }

}

export default UserService;