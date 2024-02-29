import {sequelize} from "./connection.database";
import { ApplicationModel } from "./models/Application.models";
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
  Requisition.hasMany(ApplicationModel, { foreignKey: 'applicationID' });

  ApplicationModel.belongsTo(Candidates, { foreignKey: 'candidateID', targetKey: 'candidateID',onDelete: 'CASCADE' });
  Candidates.hasMany(ApplicationModel, { foreignKey: 'applicationID' });

  Feedback.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email',onDelete: 'CASCADE' });
  User.hasMany(Feedback, { foreignKey: 'createdBy' });

  Feedback.belongsTo(Interview, { foreignKey: 'interviewID', targetKey: 'interviewID',onDelete: 'CASCADE' });
  Interview.hasOne(Feedback, { foreignKey: 'feedbackID' });

  Interview.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email' ,onDelete: 'CASCADE'});
  User.hasMany(Interview, { foreignKey: 'createdBy' });

  Interview.belongsTo(User, { foreignKey: 'updatedBy', targetKey: 'email',onDelete: 'CASCADE' });
  User.hasMany(Interview, { foreignKey: 'updatedBy' });

  Interview.belongsTo(Requisition, { foreignKey: 'requisitionID', targetKey: 'requisitionID',onDelete: 'CASCADE' });
  Requisition.hasMany(Interview, { foreignKey: 'interviewID' });

  Interview.belongsTo(ApplicationModel, { foreignKey: 'applicationID', targetKey: 'applicationID' ,onDelete: 'CASCADE'});
  ApplicationModel.hasMany(Interview, { foreignKey: 'interviewID' });

  Requisition.belongsTo(User, { foreignKey: 'createdBy', targetKey: 'email' ,onDelete: 'CASCADE'});
  User.hasMany(Requisition, { foreignKey: 'createdBy' });

  Requisition.belongsTo(User, { foreignKey: 'updatedBy', targetKey: 'email' ,onDelete: 'CASCADE'});
  User.hasMany(Requisition, { foreignKey: 'updatedBy' });

  
    sequelize.sync().then(() => {
    console.log("Database is ready");
  });
};


export default dbConnection;