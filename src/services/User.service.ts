import UserRepository from '../database/repositories/UserRepository';
import { User } from '../database/models/User.models';
class UserService {
  private repository: UserRepository = new UserRepository();

 // methods
  public createUser({ email, role }: User): User {
    const newUser: User = {
      email,
      role,
    };
    return this.repository.create(newUser);
  }
  public readUser(email:string) {
    return this.repository.readById(email);
  }
  public updateUser(user:User){
    return this.repository.update(user);
  }
}

export default UserService;