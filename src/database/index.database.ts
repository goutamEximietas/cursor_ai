import logger from "../logger";
import {sequelize} from "./connection.database"
import { ApplicationModel } from "./models/Application.models";
import { BusinessUnit } from "./models/BusinessUnit.models";
import { Candidates } from "./models/Candidates.models";
import { Feedback } from "./models/Feedback.models";
import { Interview } from "./models/Interview.models";
import { Requisition } from "./models/Requisition.models";
import { User } from "./models/User.models";


const dbConnection = () => {

  Candidates.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email',onDelete: 'CASCADE' });
  User.hasMany(Candidates, { foreignKey: 'createdBy' });

  Candidates.belongsTo(User, { foreignKey: 'updatedBy', targetKey: 'email',onDelete: 'CASCADE' });
  User.hasMany(Candidates, { foreignKey: 'updatedBy' });

  ApplicationModel.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email',onDelete: 'CASCADE' });
  User.hasMany(ApplicationModel, { foreignKey: 'createdBy' });

  ApplicationModel.belongsTo(User, { foreignKey: 'updatedBy', targetKey: 'email',onDelete: 'CASCADE' });
  User.hasMany(ApplicationModel, { foreignKey: 'updatedBy' });

  ApplicationModel.belongsTo(Requisition, { foreignKey: 'requisitionID', targetKey: 'requisitionID',onDelete: 'CASCADE' });
  Requisition.hasMany(ApplicationModel, { foreignKey: 'requisitionID' });

  ApplicationModel.belongsTo(Candidates, { foreignKey: 'candidateID', targetKey: 'candidateID',onDelete: 'CASCADE' });
  Candidates.hasMany(ApplicationModel, { foreignKey: 'candidateID' });

  Feedback.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email',onDelete: 'CASCADE' });
  User.hasMany(Feedback, { foreignKey: 'createdBy' });

  Feedback.belongsTo(Interview, { foreignKey: 'interviewID', targetKey: 'interviewID',onDelete: 'CASCADE' });
  Interview.hasOne(Feedback, { foreignKey: 'interviewID' });

  Feedback.belongsTo(ApplicationModel, {foreignKey: 'applicationID', targetKey: 'applicationID', onDelete: 'CASCADE'});
  ApplicationModel.hasMany(Feedback, { foreignKey: 'applicationID'});

  Interview.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email' ,onDelete: 'CASCADE'});
  User.hasMany(Interview, { foreignKey: 'createdBy' });

  Interview.belongsTo(User, { foreignKey: 'updatedBy', targetKey: 'email',onDelete: 'CASCADE' });
  User.hasMany(Interview, { foreignKey: 'updatedBy' });

  Interview.belongsTo(Requisition, { foreignKey: 'requisitionID', targetKey: 'requisitionID',onDelete: 'CASCADE' });
  Requisition.hasMany(Interview, { foreignKey: 'requisitionID' });

  Interview.belongsTo(ApplicationModel, { foreignKey: 'applicationID', targetKey: 'applicationID' ,onDelete: 'CASCADE'});
  ApplicationModel.hasMany(Interview, { foreignKey: 'applicationID' });

  Requisition.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email' ,onDelete: 'CASCADE'});
  User.hasMany(Requisition, { foreignKey: 'createdBy' });

  Requisition.belongsTo(User, { foreignKey: 'updatedBy', targetKey: 'email' ,onDelete: 'CASCADE'});
  User.hasMany(Requisition, { foreignKey: 'updatedBy' });


  Requisition.belongsTo(BusinessUnit, {foreignKey: 'businessUnit', targetKey: 'businessUnit'});
  BusinessUnit.hasMany(Requisition,{foreignKey: 'businessUnit'});
  
  //skill and candidate need to be done
  
  sequelize.sync().then(() => {
    logger.info("Database is ready");
  });
  // sequelize.authenticate().then(() => {
  //     logger.info("Database is ready");
  //   });
};

export default dbConnection;