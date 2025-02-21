const { DataTypes } = require('sequelize');
const dbDetails = require('../../models/index');

const sequelize = dbDetails.sequelize;

const ApplicationModelDefinition = require('./models/application');
const BusinessUnitModelDefinition = require('./models/businessunitModel');
const CandidateModelDefinition = require('./models/candidates');
const FeedbackModelDefinition = require('./models/feedback');
const InterviewModelDefinition = require('./models/interview');
const JobDetailsModelDefinition = require('./models/jobdetails');
const LocationModelDefinition = require('./models/location');
const RequisitionModelDefinition = require('./models/requisition');
const SkillsModelDefinition = require('./models/skills');
const UsersModelDefinition = require('./models/user');
const ClientModelDefinition = require('./models/client');
const supportModelDefinition = require('./models/support');
const TagsModelDefinition = require('./models/tags');
const SourceModelDefinition = require('./models/source');
const TitleModelDefinition = require('./models/title');
const ScreeningQuestionnaireModelDefinition = require('./models/screeningQuestionnaire');

exports.Application = ApplicationModelDefinition(sequelize, DataTypes);
exports.BusinessUnit = BusinessUnitModelDefinition(sequelize, DataTypes);
exports.Candidate = CandidateModelDefinition(sequelize, DataTypes);
exports.Feedback = FeedbackModelDefinition(sequelize, DataTypes);
exports.Interview = InterviewModelDefinition(sequelize, DataTypes);
exports.JobDetails = JobDetailsModelDefinition(sequelize, DataTypes);
exports.Location = LocationModelDefinition(sequelize, DataTypes);
exports.Requisition = RequisitionModelDefinition(sequelize, DataTypes);
exports.Skills = SkillsModelDefinition(sequelize, DataTypes);
exports.User = UsersModelDefinition(sequelize, DataTypes);
exports.Client = ClientModelDefinition(sequelize, DataTypes);
exports.Support = supportModelDefinition(sequelize, DataTypes);
exports.Tag = TagsModelDefinition(sequelize, DataTypes);
exports.Source = SourceModelDefinition(sequelize, DataTypes);
exports.Title = TitleModelDefinition(sequelize, DataTypes);
exports.ScreeningQuestionnaire = ScreeningQuestionnaireModelDefinition(
  sequelize,
  DataTypes,
);
