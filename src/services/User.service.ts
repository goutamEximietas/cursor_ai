import UserRepository from '../database/repositories/UserRepository';
import { UserAttributes } from '../database/models/User.models';
import { roles } from '../utils/constants.utils';
import { getPanelistName } from '../utils/functions.utils';
class UserService {
  private repository: UserRepository = new UserRepository();

  // methods
  public createUser(
    entity: UserAttributes,
  ): Promise<UserAttributes | undefined> {
    return this.repository.create(entity);
  }
  public readUser(email: string) {
    return this.repository.readById(email);
  }
  public updateUser(user: UserAttributes) {
    return this.repository.update(user);
  }
  public updateGoogleTokenOfUser(user: UserAttributes) {
    return this.repository.updateGoogleTokens(user);
  }
  public getAllBusinessUnitDetails() {
    return this.repository.getAllBusinessUnitDetails();
  }

  public async getAllPanelists() {
    const panelists = await this.repository.getAllPanelists();
    const panelistEmails = panelists.map((panelist: any) => panelist.email);
    return panelistEmails;
  }

  public async getAllUserEmails() {
    const users = await this.repository.getAllUserEmails();
    const userEmails = users.map((user: any) => user.email);
    return userEmails;
  }

  public async ifUserExist(email: string) {
    const user = await this.repository.readById(email);
    if (user === undefined) return false;
    else return true;
  }

  public async addPanelistFromRequisition(
    email: string,
    transaction: any,
    createdBy: string,
  ) {
    const role = roles?.PANELIST;
    const name = getPanelistName(email);
    const isUserValid = true;
    const token = null;
    const entity = {
      email,
      role,
      name,
      isUserValid,
      token,
      createdBy,
    };
    // console.log({entity})
    const response = await this.repository.addPanelistFromRequisition(
      entity,
      transaction,
    );
  }

  public async getUsersByRoles(
    roles: string[],
    attributes: string[] = ['email'],
  ) {
    return await this.repository.getUsersAttributesByRole(
      roles,
      (attributes = ['email']),
    );
  }
}

export default UserService;
