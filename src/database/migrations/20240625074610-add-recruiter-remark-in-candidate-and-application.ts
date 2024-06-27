'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Add recruiter-remark column in candidate and application
    await queryInterface.addColumn('Candidates', 'recruiterRemark', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('Applications', 'recruiterRemark', {
        type: Sequelize.STRING,
        allowNull: true,
      });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Remove recruiter-remark column in candidate and application 
    await queryInterface.removeColumn('Candidates', 'recruiterRemark');
    await queryInterface.removeColumn('Applications', 'recruiterRemark');
  },
};