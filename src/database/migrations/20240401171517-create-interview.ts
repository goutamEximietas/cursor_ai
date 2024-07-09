'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface: any, Sequelize: any) {
    await queryInterface.createTable('Interviews', {
      interviewID: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },

      requisitionID: {
        type: Sequelize.INTEGER,
      },
      applicationID: {
        type: Sequelize.INTEGER,
      },
      roundName: {
        type: Sequelize.STRING,
      },
      roundNumber: {
        type: Sequelize.INTEGER,
      },
      interviewStartTime: {
        type: Sequelize.TIME,
      },
      interviewEndTime: {
        type: Sequelize.TIME,
      },
      date: {
        type: Sequelize.DATE,
      },
      interviewLink: {
        type: Sequelize.STRING,
      },
      interviewers: {
        type: Sequelize.ARRAY(Sequelize.STRING),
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
    await queryInterface.dropTable('Interviews');
  },
};
