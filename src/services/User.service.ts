import UserRepository from '../database/repositories/UserRepository';
import { UserAttributes } from '../database/models/User.models';
class UserService {
  private repository: UserRepository = new UserRepository();

 // methods
  public createUser({ email, role, isValid,name }: UserAttributes): UserAttributes {
    const newUser: UserAttributes = {
      email,
      name,
      role,
      isValid
    };
    return this.repository.create(newUser);
  }
  public readUser(email:string) {
    return this.repository.readById(email);
  }
  public updateUser(user:UserAttributes){
    return this.repository.update(user);
  }
}

export default UserService;