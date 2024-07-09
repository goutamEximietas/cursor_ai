'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.createTable('Candidates', {
      candidateID: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      name: {
        type: Sequelize.STRING,
      },
      email: {
        type: Sequelize.STRING,
      },
      phone: {
        type: Sequelize.JSON,
      },
      permanentLocation: {
        type: Sequelize.STRING,
      },
      currentLocation: {
        type: Sequelize.STRING,
      },
      skills: {
        type: Sequelize.ARRAY(Sequelize.STRING), // Specify the data type of array values
        allowNull: false,
      },
      currentCTC: {
        type: Sequelize.FLOAT,
      },
      expectedCTC: {
        type: Sequelize.FLOAT,
      },
      noticePeriod: {
        type: Sequelize.INTEGER,
      },
      experience: {
        type: Sequelize.FLOAT,
      },
      resumeFileKey: {
        type: Sequelize.JSON,
      },
      isCandidateValid: {
        type: Sequelize.BOOLEAN,
      },
      createdBy: {
        type: Sequelize.STRING,
      },
      updatedBy: {
        type: Sequelize.STRING,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });
  },
  async down(queryInterface: any, Sequelize: any) {
    await queryInterface.dropTable('Candidates');
  },
};
