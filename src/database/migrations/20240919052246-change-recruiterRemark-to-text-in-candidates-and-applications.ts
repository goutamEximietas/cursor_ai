'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface: any, Sequelize: any) => {
    // Change recruiterRemark column from STRING to TEXT in candidates
    await queryInterface.changeColumn('Candidates', 'recruiterRemark', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    // Change recruiterRemark column from STRING to TEXT in applications
    await queryInterface.changeColumn('Applications', 'recruiterRemark', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  down: async (queryInterface: any, Sequelize: any) => {
    // Revert recruiterRemark column back to STRING in candidates
    await queryInterface.changeColumn('Candidates', 'recruiterRemark', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    // Revert recruiterRemark column back to STRING in applications
    await queryInterface.changeColumn('Applications', 'recruiterRemark', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },
};
