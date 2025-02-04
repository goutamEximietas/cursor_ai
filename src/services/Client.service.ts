import { Op } from 'sequelize';
import { IClients } from '../database/models/client';
import ClientRepository from '../database/repositories/Client.repository';
import { clientStatus } from '../utils/constants.utils';
class ClientService {
  private repository: ClientRepository = new ClientRepository();

  // methods
  public async getAllClientsAndProjects() {
    //to get all the details from Clients table
    return this.repository.read();
  }
  public async readByClient(client: string) {
    return this.repository.readByClient(client);
  }
  // public async checkProjectInClient(project: string, client: string) {
  //   try {
  //     // const
  //   } catch (error) {
  //     throw error;
  //   }
  // }
  public async create(
    entity: IClients,
    transaction: any,
  ): Promise<IClients | undefined> {
    //to create a client and project
    try {
      const existingClient = await this.repository.readByClient(
        entity?.client as string,
      );
      if (existingClient) {
        throw new Error('Client already exist');
      }
      return this.repository.createOne(entity, transaction);
    } catch (error) {
      throw error;
    }
  }
  public async addProjectToExistingClient(
    client: string,
    project: string,
    transaction: any,
  ) {
    // return this.repository.addProjectToClient(project,client)
    try {
      let clientRecord = await this.repository.getAllProjectsOfClient(client);
      // console.log({clientRecord})
      if (!clientRecord) {
        throw new Error('Client not found');
      }

      let projectsOfClient: string[] = clientRecord.projects || [];
      // console.log({ projectsOfClient });
      let updatedResponse;
      if (!projectsOfClient.includes(project)) {
        projectsOfClient.push(project);
        updatedResponse = await this.repository.updateOne(
          {
            client,
            projectsOfClient,
          },
          transaction,
        );
      } else {
        throw new Error(`Project already exist in this client`);
      }

      return updatedResponse;
    } catch (error) {
      console.error('Error adding project to client:', error);
      throw error; // Rethrow the error to the caller or handle it as appropriate
    }
  }
  public async getAllClientsAndProjectsWithSearchQuery(searchQuery: string) {
    //to get all the details from Clients table
    let where = {
      client: { [Op.iLike]: `%${searchQuery}%` },
      clientStatus: clientStatus.ACTIVE,
    };
    return this.repository.findAllWithSearchQuery(where);
  }

  public async getAllClients(searchQuery: string) {
    //to get all the details from Clients table
    let where = {
      client: { [Op.iLike]: `%${searchQuery}%` },
      clientStatus: clientStatus.ACTIVE,
    };
    return this.repository.findClients(where, []);
  }
  public async getAllClientsWihoutSearch() {
    //to get all the details from Clients table
    let where = {
      clientStatus: clientStatus.ACTIVE,
    };
    return this.repository.findClients(where, []);
  }
}

export default ClientService;
